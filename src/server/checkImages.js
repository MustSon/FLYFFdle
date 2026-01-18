import monsters from "./monstersData";
import items from "./itemsData";

async function checkImages() {
  console.log("Checking Monster Data");
  for (const m of monsters) {
    try {
      const r = await fetch(m.image);
      if (!r.ok) {
        console.log("Broken:", m.image);
      } else {
        console.log("OK", m.id);
      }
    } catch {
      console.log("Error:", m.image);
    }

    await new Promise((r) => setTimeout(r, 50));
  }
  console.log("Checking Items Data");
  for (const m of items) {
    try {
      const r = await fetch(m.image);
      if (!r.ok) {
        console.log("Broken:", m.image);
      } else {
        console.log("OK", m.id);
      }
    } catch {
      console.log("Error:", m.image);
    }

    await new Promise((r) => setTimeout(r, 50));
  }
}

checkImages();
