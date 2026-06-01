/**
 * Sample dataset for testing the analytics dashboard.
 * Simulates a sales dataset with temporal, numerical, and categorical columns.
 */

const categories = ["Electronics", "Clothing", "Food", "Home", "Sports"];
const regions = ["North", "South", "East", "West"];
const months = [
  "2024-01", "2024-02", "2024-03", "2024-04", "2024-05", "2024-06",
  "2024-07", "2024-08", "2024-09", "2024-10", "2024-11", "2024-12",
];

function rand(min: number, max: number) {
  return Math.round(min + Math.random() * (max - min));
}

export function generateSampleData(): Record<string, unknown>[] {
  const data: Record<string, unknown>[] = [];
  for (const month of months) {
    for (const category of categories) {
      for (const region of regions) {
        data.push({
          Date: `${month}-15`,
          Category: category,
          Region: region,
          Revenue: rand(5000, 80000),
          Units_Sold: rand(50, 2000),
          Profit: rand(1000, 30000),
          Customer_Count: rand(20, 500),
        });
      }
    }
  }
  return data;
}
