import foodCatalogModel from "../models/foodCatalogModel.js";
import { defaultFoodCatalog } from "../data/defaultFoodCatalog.js";

const ensureDefaultCatalog = async () => {
  const count = await foodCatalogModel.countDocuments();
  if (count === 0) {
    await foodCatalogModel.insertMany(defaultFoodCatalog);
  }
};

const listCatalogs = async (req, res) => {
  try {
    await ensureDefaultCatalog();
    const catalogs = await foodCatalogModel.find({ isActive: true }).sort({ categoryName: 1 });
    return res.json({ success: true, data: catalogs });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const adminListCatalogs = async (req, res) => {
  try {
    await ensureDefaultCatalog();
    const catalogs = await foodCatalogModel.find({}).sort({ createdAt: -1 });
    return res.json({ success: true, data: catalogs });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const createCatalog = async (req, res) => {
  try {
    const { categoryName, items = [] } = req.body;
    if (!categoryName) {
      return res.status(400).json({ success: false, message: "categoryName is required" });
    }

    const exists = await foodCatalogModel.findOne({ categoryName });
    if (exists) {
      return res.status(409).json({ success: false, message: "Category already exists" });
    }

    const catalog = await foodCatalogModel.create({
      categoryName,
      items: Array.isArray(items) ? items.filter(Boolean) : []
    });

    return res.status(201).json({ success: true, data: catalog });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateCatalog = async (req, res) => {
  try {
    const { id } = req.params;
    const { categoryName, items, isActive } = req.body;

    const payload = {};
    if (typeof categoryName === "string") payload.categoryName = categoryName;
    if (Array.isArray(items)) payload.items = items.filter(Boolean);
    if (typeof isActive === "boolean") payload.isActive = isActive;

    const updated = await foodCatalogModel.findByIdAndUpdate(id, payload, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Catalog not found" });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeCatalog = async (req, res) => {
  try {
    const { id } = req.params;
    const removed = await foodCatalogModel.findByIdAndDelete(id);
    if (!removed) {
      return res.status(404).json({ success: false, message: "Catalog not found" });
    }
    return res.json({ success: true, message: "Catalog removed" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export { listCatalogs, adminListCatalogs, createCatalog, updateCatalog, removeCatalog };
