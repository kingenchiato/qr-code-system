const QRCode = require("qrcode");
const fs = require("fs");
const path = require("path");

const origin = process.argv[2] || "http://localhost:3000";
const codes = ["kyoto-sakura", "osaka-naniwa", "kanazawa-haku"];
const dir = path.join(process.cwd(), "public", "qr");
fs.mkdirSync(dir, { recursive: true });

(async () => {
  for (const code of codes) {
    const file = path.join(dir, `${code}.png`);
    await QRCode.toFile(file, `${origin}/s/${code}`, {
      width: 800,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#10233A", light: "#FFFFFF" },
    });
    console.log(`${file} -> ${origin}/s/${code}`);
  }
})();
