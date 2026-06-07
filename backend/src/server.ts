import "dotenv/config";
import { app } from "./app.js";

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`DevHook API server is running on http://localhost:${PORT}`);
});
