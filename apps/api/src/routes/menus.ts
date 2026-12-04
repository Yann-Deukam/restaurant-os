
import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";

import {
  getRestaurantMenu,
  createMenuCategory,
  createMenuItem,
  updateMenuPublication,
  getPublicMenu,
  updateMenuCategory,
  archiveMenuCategory,
  updateMenuItem,
  updateMenuItemAvailability,
  archiveMenuItem,
  updateMenuImage,
} from "../services/menu.service.js";

import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

import {
  uploadMenuImage,
  deleteMenuImage,
} from "../services/storage.service.js";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    callback(
      null,
      allowedMimeTypes.includes(file.mimetype),
    );
  },
});

const menuRouter: ExpressRouter = Router();

const restaurantParamsSchema = z.object({
  restaurantId: z.string().uuid(),
});

const categoryParamsSchema = restaurantParamsSchema.extend({
  categoryId: z.string().uuid(),
});

const itemParamsSchema = restaurantParamsSchema.extend({
  itemId: z.string().uuid(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().max(1000).optional(),
  imageUrl: z.string().url().optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().max(1000).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
}).refine((data) => Object.keys(data).length > 0);

const menuItemSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  description: z.string().max(2000).optional(),
  imageUrl: z.string().url().optional(),
  price: z.number().int().min(0),
  preparationTimeMinutes: z.number().int().min(0).max(1440).optional(),
  displayOrder: z.number().int().min(0).optional(),
});

const menuItemUpdateSchema = z.object({
  categoryId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().max(2000).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  price: z.number().int().min(0).optional(),
  preparationTimeMinutes: z.number().int().min(0).max(1440).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
}).refine((data) => Object.keys(data).length > 0);

const availabilitySchema = z.object({
  isAvailable: z.boolean(),
});

const publicationSchema = z.object({
  isPublished: z.boolean(),
});

// Route publique : consultation par slug
menuRouter.get("/public/:slug", async (req, res, next) => {
  try {
    const slug = z.string().min(1).max(150).safeParse(req.params.slug);

    if (!slug.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu address.",
      });
    }

    const menu = await getPublicMenu(slug.data);

    if (!menu) {
      return res.status(404).json({
        success: false,
        message: "Menu not found or not published.",
      });
    }

    return res.status(200).json({
      success: true,
      data: menu,
    });
  } catch (error) {
    next(error);
  }
});

// Consultation du menu dans le dashboard
menuRouter.get(
  "/restaurants/:restaurantId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(401).json({
          success: false,
          message: "Invalid request or authentication required.",
        });
      }

      const menu = await getRestaurantMenu(
        params.data.restaurantId,
        req.authUser.id,
      );

      if (!menu) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: menu });
    } catch (error) {
      next(error);
    }
  },
);

// Création d'une catégorie
menuRouter.post(
  "/restaurants/:restaurantId/categories",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = categorySchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid category information.",
        });
      }

      const category = await createMenuCategory(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(201).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  },
);

// Modification d'une catégorie
menuRouter.patch(
  "/restaurants/:restaurantId/categories/:categoryId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = categoryParamsSchema.safeParse(req.params);
      const validation = categoryUpdateSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid category information.",
        });
      }

      const category = await updateMenuCategory(
        params.data.restaurantId,
        params.data.categoryId,
        req.authUser.id,
        validation.data,
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  },
);

// Archivage d'une catégorie
menuRouter.patch(
  "/restaurants/:restaurantId/categories/:categoryId/archive",
  authenticate,
  async (req, res, next) => {
    try {
      const params = categoryParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid category request.",
        });
      }

      const category = await archiveMenuCategory(
        params.data.restaurantId,
        params.data.categoryId,
        req.authUser.id,
      );

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Category archived successfully.",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },
);

// Création d'un plat
menuRouter.post(
  "/restaurants/:restaurantId/items",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = menuItemSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item information.",
        });
      }

      const item = await createMenuItem(
        params.data.restaurantId,
        req.authUser.id,
        validation.data,
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Restaurant or category not found.",
        });
      }

      return res.status(201).json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  },
);

// Modification d'un plat
menuRouter.patch(
  "/restaurants/:restaurantId/items/:itemId",
  authenticate,
  async (req, res, next) => {
    try {
      const params = itemParamsSchema.safeParse(req.params);
      const validation = menuItemUpdateSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item information.",
        });
      }

      const item = await updateMenuItem(
        params.data.restaurantId,
        params.data.itemId,
        req.authUser.id,
        validation.data,
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Menu item or category not found.",
        });
      }

      return res.status(200).json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  },
);

// Changement de disponibilité d'un plat
menuRouter.patch(
  "/restaurants/:restaurantId/items/:itemId/availability",
  authenticate,
  async (req, res, next) => {
    try {
      const params = itemParamsSchema.safeParse(req.params);
      const validation = availabilitySchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid availability request.",
        });
      }

      const item = await updateMenuItemAvailability(
        params.data.restaurantId,
        params.data.itemId,
        req.authUser.id,
        validation.data.isAvailable,
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Menu item not found or access denied.",
        });
      }

      return res.status(200).json({ success: true, data: item });
    } catch (error) {
      next(error);
    }
  },
);

// Archivage d'un plat
menuRouter.patch(
  "/restaurants/:restaurantId/items/:itemId/archive",
  authenticate,
  async (req, res, next) => {
    try {
      const params = itemParamsSchema.safeParse(req.params);

      if (!params.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid menu item request.",
        });
      }

      const item = await archiveMenuItem(
        params.data.restaurantId,
        params.data.itemId,
        req.authUser.id,
      );

      if (!item) {
        return res.status(404).json({
          success: false,
          message: "Menu item not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Menu item archived successfully.",
        data: item,
      });
    } catch (error) {
      next(error);
    }
  },
);

// Publication / dépublication du menu
menuRouter.patch(
  "/restaurants/:restaurantId/publication",
  authenticate,
  async (req, res, next) => {
    try {
      const params = restaurantParamsSchema.safeParse(req.params);
      const validation = publicationSchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid publication request.",
        });
      }

      const menu = await updateMenuPublication(
        params.data.restaurantId,
        req.authUser.id,
        validation.data.isPublished,
      );

      if (!menu) {
        return res.status(404).json({
          success: false,
          message: "Restaurant not found or access denied.",
        });
      }

      return res.status(200).json({
        success: true,
        message: validation.data.isPublished
          ? "Menu published successfully."
          : "Menu unpublished successfully.",
        data: menu,
      });
    } catch (error) {
      next(error);
    }
  },
);


menuRouter.post(
  "/restaurants/:restaurantId/images",
  authenticate,
  receiveMenuImage,
  async (req, res, next) => {
    let uploadedFileId: string | null = null;

    try {
      const params = restaurantParamsSchema.safeParse(
        req.params,
      );

      const bodySchema = z.object({
        targetType: z.enum(["category", "item"]),
        targetId: z.string().uuid(),
      });

      const validation = bodySchema.safeParse(req.body);

      if (!params.success || !validation.success || !req.authUser) {
        return res.status(400).json({
          success: false,
          message: "Invalid image upload information.",
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid image.",
        });
      }

      // Vérification réelle du format du fichier.
      const detectedType = await fileTypeFromBuffer(
        req.file.buffer,
      );

      const allowedTypes = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
      } as const;

      if (
        !detectedType ||
        !(detectedType.mime in allowedTypes)
      ) {
        return res.status(400).json({
          success: false,
          message: "Only JPEG, PNG and WebP images are allowed.",
        });
      }

      const extension =
        allowedTypes[
          detectedType.mime as keyof typeof allowedTypes
        ];

      // Envoi vers Appwrite Storage.
      const uploaded = await uploadMenuImage({
        buffer: req.file.buffer,
        restaurantId: params.data.restaurantId,
        extension,
      });

      uploadedFileId = uploaded.fileId;

      // Enregistrement de l'URL dans PostgreSQL.
      const updatedRecord = await updateMenuImage(
        params.data.restaurantId,
        validation.data.targetId,
        validation.data.targetType,
        req.authUser.id,
        uploaded.imageUrl,
      );

      if (!updatedRecord) {
        await deleteMenuImage(uploaded.fileId);
        uploadedFileId = null;

        return res.status(404).json({
          success: false,
          message: "Menu item or category not found, or access denied.",
        });
      }

      uploadedFileId = null;

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully.",
        data: {
          id: updatedRecord.id,
          imageUrl: updatedRecord.image_url,
        },
      });
    } catch (error) {
      // Si PostgreSQL échoue après l'upload,
      // on supprime le fichier pour éviter un orphelin.
      if (uploadedFileId) {
        try {
          await deleteMenuImage(uploadedFileId);
        } catch (cleanupError) {
          console.error(
            "Could not delete orphaned menu image:",
            cleanupError,
          );
        }
      }

      next(error);
    }
  },
);


export { menuRouter };

function receiveMenuImage(
  req: import("express").Request,
  res: import("express").Response,
  next: import("express").NextFunction,
) {
  imageUpload.single("image")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE"
        ? 413
        : 400;

      return res.status(status).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Image must not exceed 5 MB."
            : "Invalid image upload.",
      });
    }

    if (error) return next(error);

    next();
  });
}