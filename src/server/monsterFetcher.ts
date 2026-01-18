// saveMonsters.js
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function fetchFlyffMonsters() {
  try {
    const response = await fetch("https://api.flyff.com/monster");
    if (!response.ok) throw new Error(`API Error: ${response.status}`);

    const allMonsterIds = await response.json();
    const monsters = [];
    let i = 0;

    for (const monsterId of allMonsterIds) {
      try {
        const monsterResponse = await fetch(
          `https://api.flyff.com/monster/${monsterId}`,
        );
        if (!monsterResponse.ok) continue;

        const monsterData = await monsterResponse.json();

        monsters.push({
          id: monsterId,
          name:
            monsterData.name?.en || monsterData.name || `Monster ${monsterId}`,
          level: monsterData.level,
          image: monsterData.icon
            ? `https://api.flyff.com/image/monster/${monsterData.icon}`
            : "/assets/default-monster.png",
        });

        i++;
        console.log(`${i} fetched Monster with ID ${monsterId}`);
      } catch (e) {
        console.log("Error at Monster", monsterId);
      }

      await new Promise((r) => setTimeout(r, 100));
    }

    const jsContent = `export default ${JSON.stringify(monsters, null, 2)};`;
    const jsPath = path.join(__dirname, "monstersData.js");
    await fs.writeFile(jsPath, jsContent, "utf8");

    console.log(`Fertig: ${monsters.length} Monster gespeichert`);
  } catch (error) {
    console.error("Fehler:", error);
  }
}
async function fetchItems() {
  const res = await fetch("https://api.flyff.com/item");
  const ids = await res.json();
  console.log(`found ${ids.length} items`);

  const items = [];
  let i = 0;
  await fs.writeFile("greenItemsData2.js", "export default [\n", "utf8");

  let first = true;
  for (const id of ids) {
    const item = await fetch(`https://api.flyff.com/item/${id}`).then((r) =>
      r.json(),
    );

    if (
      (item.category === "armor" || item.category === "weapon") &&
      item.rarity === "rare"
    ) {
      items.push({
        id,
        name: item.name?.en || item.name,
        level: item.level,
        image: item.icon
          ? `https://api.flyff.com/image/item/${item.icon}`
          : null,
      });

      const data = JSON.stringify(
        {
          id,
          name: item.name?.en || item.name,
          level: item.level,
          image: item.icon
            ? `https://api.flyff.com/image/item/${item.icon}`
            : null,
        },
        null,
        2,
      );

      await fs.appendFile(
        "greenItemsData2.js",
        (first ? "" : ",\n") + data,
        "utf8",
      );

      first = false;

      console.log(`saved ${items.length}`, item.name?.en || item.name);
      await new Promise((r) => setTimeout(r, 100));
      i++;
    } else {
      await new Promise((r) => setTimeout(r, 100));
    }
    i++;
    console.log(`fetched ${i} items.`);
  }
}
