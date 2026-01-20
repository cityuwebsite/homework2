(function () {
  const App = window.App;

  function parseCSVLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      const next = line[i + 1];
      if (char === '"' && inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  }

  function parseCSV(text) {
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
    if (!lines.length) return [];
    const headers = parseCSVLine(lines[0]).map((h) => h.trim());
    return lines.slice(1).map((line) => {
      const values = parseCSVLine(line);
      const obj = {};
      headers.forEach((header, index) => {
        obj[header] = values[index] !== undefined ? values[index] : "";
      });
      return obj;
    });
  }

  function normalizeProduct(row) {
    const tags = row.tags ? row.tags.split(",").map((t) => t.trim()).filter(Boolean) : [];
    let variants = [];
    if (row.variants && row.variants.trim()) {
      try {
        variants = JSON.parse(row.variants);
      } catch (err) {
        variants = [];
      }
    }
    return {
      product_id: row.product_id,
      slug: row.slug,
      product_name: row.product_name,
      short_description: row.short_description,
      category: row.category,
      category_sort_order: Number(row.category_sort_order || 0),
      product_sort_order: Number(row.product_sort_order || 0),
      tags,
      base_price: Number(row.base_price || 0),
      display_size: row.display_size,
      image_main: row.image_main,
      image_1: row.image_1,
      image_2: row.image_2,
      image_3: row.image_3,
      image_4: row.image_4,
      variants,
      in_stock: String(row.in_stock).toLowerCase() === "true",
      is_active: String(row.is_active).toLowerCase() === "true",
    };
  }

  App.loadProducts = async function () {
    if (App._productCache) return App._productCache;
    const csvPath = App.config.basePath + "assets/csv/grocery_demo_en.csv";
    try {
      const res = await fetch(csvPath);
      const text = await res.text();
      const rows = parseCSV(text);
      const products = rows
        .map(normalizeProduct)
        .filter((item) => item.is_active)
        .sort((a, b) => {
          if (a.category_sort_order !== b.category_sort_order) {
            return a.category_sort_order - b.category_sort_order;
          }
          return a.product_sort_order - b.product_sort_order;
        });
      App._productCache = products;
      return products;
    } catch (err) {
      App.showToast("CSV load failed. Use Live Server if file fetch is blocked.");
      return [];
    }
  };
})();
