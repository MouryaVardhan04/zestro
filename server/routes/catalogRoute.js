import express from "express";
import {
  listCatalogs,
  adminListCatalogs,
  createCatalog,
  updateCatalog,
  removeCatalog
} from "../controllers/catalogController.js";
import { requireAdmin } from "../middleware/access.js";

const catalogRouter = express.Router();

catalogRouter.get("/list", listCatalogs);

catalogRouter.get("/admin", requireAdmin, adminListCatalogs);
catalogRouter.post("/admin", requireAdmin, createCatalog);
catalogRouter.put("/admin/:id", requireAdmin, updateCatalog);
catalogRouter.delete("/admin/:id", requireAdmin, removeCatalog);

catalogRouter.get("/admin/list", requireAdmin, adminListCatalogs);
catalogRouter.post("/admin/create", requireAdmin, createCatalog);

export default catalogRouter;
