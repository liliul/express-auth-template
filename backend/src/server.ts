import app from "./app.ts";
import "./configs/env.ts";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
	console.log(`API rodando na porta ${PORT}`);
});
