
import {
  Client,
  ID,
  Permission,
  Role,
  Storage,
} from "node-appwrite";

import { InputFile } from "node-appwrite/file";
import { env } from "../config/env.js";

const client = new Client()
  .setEndpoint(env.APPWRITE_ENDPOINT)
  .setProject(env.APPWRITE_PROJECT_ID)
  .setKey(env.APPWRITE_API_KEY);

const storage = new Storage(client);

const BUCKET_ID = env.APPWRITE_STORAGE_BUCKET_ID;

interface UploadMenuImageInput {
  buffer: Buffer;
  restaurantId: string;
  extension: "jpg" | "png" | "webp";
}

export async function uploadMenuImage(
  input: UploadMenuImageInput,
) {
  const fileId = ID.unique();
  const fileName = `${input.restaurantId}-${fileId}.${input.extension}`;

  const uploadedFile = await storage.createFile({
    bucketId: BUCKET_ID,
    fileId,
    file: InputFile.fromBuffer(input.buffer, fileName),
    permissions: [
      Permission.read(Role.any()),
    ],
  });

  const imageUrl =
  `${env.APPWRITE_ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${uploadedFile.$id}/view?project=${env.APPWRITE_PROJECT_ID}`;

  return {
    fileId: uploadedFile.$id,
    imageUrl,
  };
}

export async function deleteMenuImage(fileId: string) {
  await storage.deleteFile({
    bucketId: BUCKET_ID,
    fileId,
  });
}
