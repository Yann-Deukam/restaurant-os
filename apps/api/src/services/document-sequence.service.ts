import type { PoolClient } from "pg";

type DocumentType = "invoice";

interface DocumentSequenceRow {
  current_value: string;
  prefix: string;
  padding_length: number;
  reset_period: "never" | "yearly" | "monthly";
  last_reset_at: Date | null;
}

interface GeneratedDocumentNumber {
  internalNumber: string;
  displayNumber: string;
}

export async function generateDocumentNumber(
  client: PoolClient,
  restaurantId: string,
  locationId: string,
  documentType: DocumentType,
): Promise<GeneratedDocumentNumber> {
  // Create the sequence automatically if it doesn't exist.
  await client.query(
    `
      INSERT INTO document_sequences (
        restaurant_id,
        location_id,
        document_type,
        prefix,
        padding_length,
        reset_period
      )
      VALUES ($1, $2, $3, 'FAC-', 6, 'never')
      ON CONFLICT (restaurant_id, location_id, document_type)
      DO NOTHING
    `,
    [restaurantId, locationId, documentType],
  );

  // Lock the sequence row to prevent duplicate numbers.
  const result = await client.query<DocumentSequenceRow>(
    `
      SELECT
        current_value::text,
        prefix,
        padding_length,
        reset_period,
        last_reset_at
      FROM document_sequences
      WHERE restaurant_id = $1
        AND location_id = $2
        AND document_type = $3
      FOR UPDATE
    `,
    [restaurantId, locationId, documentType],
  );

  const sequence = result.rows[0];

  if (!sequence) {
    throw new Error("Unable to retrieve document sequence.");
  }

  let currentValue = BigInt(sequence.current_value);
  let shouldReset = false;

  if (sequence.last_reset_at && sequence.reset_period !== "never") {
    const period = sequence.reset_period === "yearly" ? "year" : "month";

    const resetResult = await client.query<{ should_reset: boolean }>(
      `
        SELECT
          date_trunc($1, CURRENT_TIMESTAMP) >
          date_trunc($1, $2::timestamptz) AS should_reset
      `,
      [period, sequence.last_reset_at],
    );

    shouldReset = resetResult.rows[0]?.should_reset ?? false;
  }

  if (shouldReset) {
    currentValue = 0n;
  }

  const nextValue = currentValue + 1n;

  await client.query(
    `
      UPDATE document_sequences
      SET
        current_value = $4,
        last_reset_at = CASE
          WHEN last_reset_at IS NULL OR $5 = TRUE
          THEN CURRENT_TIMESTAMP
          ELSE last_reset_at
        END,
        updated_at = CURRENT_TIMESTAMP
      WHERE restaurant_id = $1
        AND location_id = $2
        AND document_type = $3
    `,
    [
      restaurantId,
      locationId,
      documentType,
      nextValue.toString(),
      shouldReset,
    ],
  );

  const internalNumber = nextValue.toString();

  const displayNumber =
    `${sequence.prefix}${internalNumber.padStart(
      sequence.padding_length,
      "0",
    )}`;

  return {
    internalNumber,
    displayNumber,
  };
}