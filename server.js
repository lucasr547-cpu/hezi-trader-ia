import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json({ limit: "15mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ status: "HEZI TRADER IA online" });
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { image, asset, timeframe, expiry } = req.body;

    if (!image || !image.startsWith("data:image/")) {
      return res.status(400).json({
        error: "Envie uma imagem válida do gráfico."
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "Chave da OpenAI não configurada no servidor."
      });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Analise este gráfico de trading.
Ativo: ${asset || "Não informado"}.
Tempo gráfico: ${timeframe || "5 minutos"}.
Expiração: ${expiry || "Não informada"}.

Responda em português:
1. Tendência observada.
2. Movimentação dos candles.
3. Suportes e resistências visíveis.
4. Possíveis sinais de CALL ou PUT.
5. Decisão: CALL, PUT ou AGUARDAR.
6. Confiança qualitativa: baixa, média ou alta.

Não invente indicadores ou preços que não estejam visíveis.
Se não houver clareza, indique AGUARDAR.
Não prometa lucro nem apresente estimativas como probabilidades estatísticas comprovadas.
Esta análise é experimental e não garante resultados.`
          },
          {
            type: "input_image",
            image_url: image,
            detail: "high"
          }
        ]
      }]
    });

    res.json({ analysis: response.output_text });

  } catch (error) {
    console.error("Erro:", error.message);

    res.status(500).json({
      error: "Não foi possível analisar o gráfico."
    });
  }
});

app.listen(PORT, () => {
  console.log(`HEZI TRADER IA rodando na porta ${PORT}`);
});
