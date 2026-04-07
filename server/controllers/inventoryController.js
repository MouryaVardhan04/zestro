import inventoryCatalogModel from "../models/inventoryCatalogModel.js";
import restaurantInventoryModel from "../models/restaurantInventoryModel.js";
import inventoryModel from "../models/inventoryModel.js";

const seedInventoryItems = [
  { name: "Roma Tomatoes", category: "Produce", unit: "kg", price: 2.5 },
  { name: "Heavy Cream 36%", category: "Dairy", unit: "Litre", price: 4.2 },
  { name: "Chicken Breast", category: "Meat", unit: "kg", price: 12.0 },
  { name: "Extra Virgin Olive Oil", category: "Dry Goods", unit: "5L Tin", price: 45.0 },
  { name: "Takeout Containers", category: "Consumables", unit: "Case", price: 55.0 },
  { name: "Yellow Onions", category: "Produce", unit: "20kg Bag", price: 18.0 },
  { name: "Espresso Beans", category: "Beverage", unit: "kg", price: 19.0 },
  { name: "Salmon Fillet", category: "Seafood", unit: "kg", price: 22.0 },
  { name: "All-Purpose Flour", category: "Grains", unit: "20kg Bag", price: 22.0 },
  { name: "Canola Oil", category: "Dry Goods", unit: "20L Drum", price: 42.0 },
  { name: "Lamb Chops", category: "Meat", unit: "kg", price: 32.0 },
  { name: "Scallops", category: "Seafood", unit: "kg", price: 42.0 }
];

const toBool = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value.toLowerCase() === "true";
  return false;
};

const toNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const ensureCatalogSeed = async () => {
  const count = await inventoryCatalogModel.countDocuments({ isDeleted: false });
  if (count > 0) return;

  await inventoryCatalogModel.insertMany(seedInventoryItems);
};

const migrateLegacyInventoryIfNeeded = async () => {
  const legacyCount = await inventoryModel.countDocuments({ isDeleted: false });
  if (!legacyCount) return;

  const alreadyMigrated = await restaurantInventoryModel.countDocuments({});
  if (alreadyMigrated > 0) return;

  const legacyRows = await inventoryModel.find({ isDeleted: false }).lean();
  if (!legacyRows.length) return;

  const catalogByKey = new Map();

  for (const row of legacyRows) {
    const key = `${String(row.name || "").trim().toLowerCase()}::${String(row.category || "").trim().toLowerCase()}::${String(row.unit || "").trim().toLowerCase()}`;
    if (!key || catalogByKey.has(key)) continue;

    const catalog = await inventoryCatalogModel.findOneAndUpdate(
      {
        name: String(row.name || "").trim(),
        category: String(row.category || "").trim(),
        unit: String(row.unit || "").trim()
      },
      {
        $set: {
          price: toNumber(row.price, 0),
          isDeleted: false
        }
      },
      { upsert: true, new: true }
    );
    catalogByKey.set(key, String(catalog._id));
  }

  for (const row of legacyRows) {
    const key = `${String(row.name || "").trim().toLowerCase()}::${String(row.category || "").trim().toLowerCase()}::${String(row.unit || "").trim().toLowerCase()}`;
    const catalogId = catalogByKey.get(key);
    if (!catalogId || !row.restaurantId) continue;

    await restaurantInventoryModel.findOneAndUpdate(
      {
        restaurantId: row.restaurantId,
        catalogId
      },
      {
        $set: {
          stock: toNumber(row.stock, 0),
          minStock: toNumber(row.minStock, 0),
          vendor: String(row.vendor || "").trim(),
          required: toBool(row.required),
          lastUpdated: row.lastUpdated ? new Date(row.lastUpdated) : new Date(),
          isDeleted: false
        }
      },
      { upsert: true }
    );
  }
};

const formatRestaurantInventoryRow = (item) => ({
  _id: item._id,
  catalogId: item.catalogId?._id || item.catalogId,
  name: item.catalogId?.name || "",
  category: item.catalogId?.category || "",
  unit: item.catalogId?.unit || "",
  price: toNumber(item.catalogId?.price, 0),
  stock: toNumber(item.stock, 0),
  minStock: toNumber(item.minStock, 0),
  required: toBool(item.required),
  vendor: item.vendor || "",
  lastUpdated: item.lastUpdated || item.updatedAt || item.createdAt
});

const listRestaurantInventory = async (req, res) => {
  try {
    const restaurantId = req.auth.id;
    await ensureCatalogSeed();
    await migrateLegacyInventoryIfNeeded();

    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const requiredOnly = toBool(req.query.requiredOnly);
    const catalogScopeAll = String(req.query.catalog || "").trim().toLowerCase() === "all";

    if (catalogScopeAll) {
      const catalogQuery = { isDeleted: false };
      if (category && category.toLowerCase() !== "all") catalogQuery.category = category;
      if (search) {
        catalogQuery.$or = [
          { name: { $regex: search, $options: "i" } },
          { category: { $regex: search, $options: "i" } }
        ];
      }

      const catalogRows = await inventoryCatalogModel.find(catalogQuery).sort({ name: 1, category: 1 });
      const catalogIds = catalogRows.map((c) => c._id);

      const restaurantRows = await restaurantInventoryModel
        .find({ restaurantId, catalogId: { $in: catalogIds }, isDeleted: false })
        .lean();

      const byCatalogId = new Map(restaurantRows.map((r) => [String(r.catalogId), r]));

      const merged = catalogRows
        .map((c) => {
          const attached = byCatalogId.get(String(c._id));
          return {
            _id: attached?._id || c._id,
            catalogId: c._id,
            name: c.name,
            category: c.category,
            unit: c.unit,
            price: c.price,
            stock: toNumber(attached?.stock, 0),
            minStock: toNumber(attached?.minStock, 0),
            required: toBool(attached?.required),
            vendor: attached?.vendor || "",
            lastUpdated: attached?.lastUpdated || c.updatedAt || c.createdAt
          };
        })
        .filter((row) => (requiredOnly ? row.required : true));

      return res.json({ success: true, data: merged });
    }

    const restaurantQuery = { restaurantId, isDeleted: false };
    if (requiredOnly) restaurantQuery.required = true;

    const restaurantRows = await restaurantInventoryModel
      .find(restaurantQuery)
      .populate("catalogId", "name category unit price")
      .sort({ required: -1, lastUpdated: -1, createdAt: -1 });

    let result = restaurantRows.map(formatRestaurantInventoryRow);

    if (category && category.toLowerCase() !== "all") {
      result = result.filter((row) => row.category === category);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (row) =>
          String(row.name || "").toLowerCase().includes(q) ||
          String(row.vendor || "").toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, data: result });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const createRestaurantInventoryItem = async (req, res) => {
  try {
    const { name, category, unit, vendor } = req.body;
    const price = toNumber(req.body.price, -1);
    const stock = toNumber(req.body.stock, -1);
    const minStock = toNumber(req.body.minStock, -1);

    if (!name || !category || !unit || price < 0 || stock < 0 || minStock < 0) {
      return res.status(400).json({ success: false, message: "Missing or invalid inventory fields" });
    }

    const catalog = await inventoryCatalogModel.findOneAndUpdate(
      {
        name: String(name).trim(),
        category: String(category).trim(),
        unit: String(unit).trim()
      },
      {
        $set: {
          price,
          isDeleted: false
        }
      },
      { upsert: true, new: true }
    );

    const item = await restaurantInventoryModel.findOneAndUpdate(
      {
        restaurantId: req.auth.id,
        catalogId: catalog._id
      },
      {
        $set: {
          stock,
          minStock,
          required: toBool(req.body.required) || stock <= minStock,
          vendor: String(vendor || "").trim(),
          lastUpdated: req.body.lastUpdated ? new Date(req.body.lastUpdated) : new Date(),
          isDeleted: false
        }
      },
      { upsert: true, new: true }
    );

    const responseRow = {
      _id: item._id,
      catalogId: catalog._id,
      name: String(name).trim(),
      category: String(category).trim(),
      unit: String(unit).trim(),
      price,
      stock,
      minStock,
      required: item.required,
      vendor: String(vendor || "").trim(),
      lastUpdated: item.lastUpdated
    };

    return res.status(201).json({ success: true, message: "Inventory item created", data: responseRow });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const updateRestaurantInventoryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await restaurantInventoryModel.findOne({ _id: id, restaurantId: req.auth.id, isDeleted: false });

    if (!item) {
      return res.status(404).json({ success: false, message: "Inventory item not found" });
    }

    if ("vendor" in req.body) item.vendor = String(req.body.vendor || "").trim();
    if ("stock" in req.body) item.stock = toNumber(req.body.stock, item.stock);
    if ("minStock" in req.body) item.minStock = toNumber(req.body.minStock, item.minStock);

    if ("required" in req.body) {
      item.required = toBool(req.body.required);
    } else {
      item.required = item.stock <= item.minStock;
    }

    item.lastUpdated = req.body.lastUpdated ? new Date(req.body.lastUpdated) : new Date();

    const catalog = await inventoryCatalogModel.findById(item.catalogId);
    if (catalog) {
      if ("name" in req.body) catalog.name = String(req.body.name || "").trim() || catalog.name;
      if ("category" in req.body) catalog.category = String(req.body.category || "").trim() || catalog.category;
      if ("unit" in req.body) catalog.unit = String(req.body.unit || "").trim() || catalog.unit;
      if ("price" in req.body) catalog.price = toNumber(req.body.price, catalog.price);
      catalog.isDeleted = false;
      await catalog.save();
    }

    await item.save();

    return res.json({
      success: true,
      message: "Inventory item updated",
      data: {
        _id: item._id,
        catalogId: item.catalogId,
        name: catalog?.name || "",
        category: catalog?.category || "",
        unit: catalog?.unit || "",
        price: toNumber(catalog?.price, 0),
        stock: item.stock,
        minStock: item.minStock,
        required: item.required,
        vendor: item.vendor,
        lastUpdated: item.lastUpdated
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const removeRestaurantInventoryItem = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await restaurantInventoryModel.findOneAndUpdate(
      { _id: id, restaurantId: req.auth.id, isDeleted: false },
      { $set: { isDeleted: true, lastUpdated: new Date() } },
      { new: true }
    );

    if (!item) {
      return res.status(404).json({ success: false, message: "Inventory item not found" });
    }

    return res.json({ success: true, message: "Inventory item deleted" });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

const syncRestaurantInventoryCatalog = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const syncRestaurantInventory = req.body?.syncRestaurantInventory !== false;

    if (!items.length) {
      return res.status(400).json({ success: false, message: "items array is required" });
    }

    const operations = items
      .filter((item) => item && item.name && item.category && item.unit)
      .map((item) => ({
        updateOne: {
          filter: {
            name: String(item.name).trim(),
            category: String(item.category).trim(),
            unit: String(item.unit).trim()
          },
          update: {
            $set: {
              price: toNumber(item.price, 0),
              isDeleted: false
            }
          },
          upsert: true
        }
      }));

    if (!operations.length) {
      return res.status(400).json({ success: false, message: "No valid inventory items provided" });
    }

    const result = await inventoryCatalogModel.bulkWrite(operations, { ordered: false });

    let restaurantProcessed = 0;
    let restaurantInserted = 0;
    let restaurantUpdated = 0;

    if (syncRestaurantInventory) {
      const validItems = items.filter((item) => item && item.name && item.category && item.unit);
      const catalogRows = await inventoryCatalogModel.find({
        $or: validItems.map((item) => ({
          name: String(item.name).trim(),
          category: String(item.category).trim(),
          unit: String(item.unit).trim(),
          isDeleted: false
        }))
      });

      const catalogKeyToId = new Map(
        catalogRows.map((row) => [
          `${String(row.name).trim().toLowerCase()}::${String(row.category).trim().toLowerCase()}::${String(row.unit).trim().toLowerCase()}`,
          row._id
        ])
      );

      const restaurantOps = validItems
        .map((item) => {
          const key = `${String(item.name).trim().toLowerCase()}::${String(item.category).trim().toLowerCase()}::${String(item.unit).trim().toLowerCase()}`;
          const catalogId = catalogKeyToId.get(key);
          if (!catalogId) return null;
          const stock = toNumber(item.stock, 0);
          const minStock = toNumber(item.minStock, 0);
          return {
            updateOne: {
              filter: {
                restaurantId: req.auth.id,
                catalogId
              },
              update: {
                $set: {
                  stock,
                  minStock,
                  vendor: String(item.vendor || "").trim(),
                  required: toBool(item.required) || stock <= minStock,
                  lastUpdated: item.lastUpdated ? new Date(item.lastUpdated) : new Date(),
                  isDeleted: false
                }
              },
              upsert: true
            }
          };
        })
        .filter(Boolean);

      restaurantProcessed = restaurantOps.length;

      if (restaurantOps.length) {
        const restResult = await restaurantInventoryModel.bulkWrite(restaurantOps, { ordered: false });
        restaurantInserted = restResult.upsertedCount || 0;
        restaurantUpdated = restResult.modifiedCount || 0;
      }
    }

    return res.json({
      success: true,
      message: "Inventory catalog synced",
      data: {
        received: items.length,
        processed: operations.length,
        inserted: result.upsertedCount || 0,
        updated: result.modifiedCount || 0,
        matched: result.matchedCount || 0,
        restaurantInventory: {
          enabled: syncRestaurantInventory,
          processed: restaurantProcessed,
          inserted: restaurantInserted,
          updated: restaurantUpdated
        }
      }
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ success: false, message: "Error" });
  }
};

export {
  listRestaurantInventory,
  createRestaurantInventoryItem,
  updateRestaurantInventoryItem,
  removeRestaurantInventoryItem,
  syncRestaurantInventoryCatalog
};
