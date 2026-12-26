import fs from "node:fs";
import path from "node:path";
export default function handler(req, res) {
  const { folder } = req.query;
  if (!["mes_images", "mes_audios", "mes_videos"].includes(folder))
    return res.status(400).json({ files: [] });
  const dir = path.join(process.cwd(), "public", folder);
  const files = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => /\.(png|jpg|jpeg|webp|mp3|wav|mp4)$/i.test(f))
    : [];
  res.json({ files, vids: files.filter((f) => /\.mp4$/i.test(f)) });
}
