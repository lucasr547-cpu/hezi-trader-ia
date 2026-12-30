import express from "express";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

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
        error: "Imagem inválida. Envie uma foto do gráfico."
      });
    }

    const prompt = `
Você é um assistente de análise técnica de gráficos para opções binárias.

DADOS INFORMADOS:
Ativo: ${asset || "Não informado"}
Tempo gráfico: ${timeframe || "Não informado"}
Expiração escolhida: ${expiry || "Não informada"}

Analise somente o que estiver visível na imagem.
Não invente preços, indicadores ou informações.
Não afirme que uma operação terá lucro ou alta probabilidade de ganho.

Responda em português do Brasil, seguindo exatamente esta estrutura:

1. DECISÃO:
CALL, PUT ou AGUARDAR.

2. MOMENTO:
Entrada agora ou aguardar confirmação?
Explique o que precisa acontecer antes de uma possível entrada.

3. EXPIRAÇÃO:
Informe a expiração escolhida pelo usuário e se ela parece adequada ao gráfico.
Não altere a escolha sem explicar.

4. TENDÊNCIA:
Alta, baixa, lateral ou indefinida.

5. ANÁLISE DAS VELAS:
Descreva as velas visíveis e se existe confirmação de movimento.

6. SUPORTE E RESISTÊNCIA:
Informe somente níveis que possam ser identificados visualmente.
Se não estiverem claros, diga isso.

7. MOTIVO DA DECISÃO:
Explique os sinais que sustentam a análise.

8. FORÇA DO SINAL:
Fraca, média ou forte.
Essa classificação é qualitativa, não representa porcentagem de acerto.

9. QUANDO EVITAR:
Informe se há lateralização, indecisão, velas contraditórias ou imagem insuficiente.

10. CONCLUSÃO:
Dê uma orientação objetiva e cautelosa.

REGRAS IMPORTANTES:
- Se houver dúvida, escolha AGUARDAR.
- Não recomende entrada sem confirmação visual suficiente.
- Não invente indicadores que não aparecem na imagem.
- Não prometa resultados nem ganhos.
- Lembre que opções binárias envolvem alto risco.
`;

    const response = await openai.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: prompt
            },
            {
              type: "input_image",
              image_url: image,
              detail: "high"
            }
          ]
        }
      ]
    });

    res.json({
      analysis: response.output_text || "Não foi possível gerar a análise."
    });

  } catch (error) {
    console.error("Erro na análise:", error.message);

    res.status(500).json({
      error: "Não foi possível analisar o gráfico. Verifique a conexão e tente novamente."
    });
  }
});

app.listen(PORT, () => {
  console.log(`HEZI TRADER IA rodando na porta ${PORT}`);
});
