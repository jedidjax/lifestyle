import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/generate-evaluation', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(503).json({
          error: 'La clé Gemini API n’est pas configurée côté serveur (Settings > Secrets).',
        });
        return;
      }

      const {
        studentName = 'Élève',
        classLevel = 'Terminale C',
        stream = 'Général',
        subject = 'Mathématiques',
        notionsToEvaluate = ['Raisonnement par récurrence'],
        difficulty = 'personnalisé (renforcement)',
      } = req.body ?? {};

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Tu es un professeur certifié de ${subject} dans l'établissement SYNAPSE COACH (HPG Coach).
Rédige une évaluation personnalisée en français pour l'élève ${studentName} en classe de ${classLevel} (filière ${stream}).
Niveau de difficulté : ${difficulty}.
Notions ciblées : ${Array.isArray(notionsToEvaluate) ? notionsToEvaluate.join(', ') : String(notionsToEvaluate)}.

Génère exactement 3 exercices progressifs (total 20 points). Utilise la syntaxe LaTeX entre $...$ ou $$...$$ pour les formules mathématiques si nécessaire. Fournis également un corrigé détaillé pour chaque exercice.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              totalScore: { type: Type.NUMBER },
              instructions: { type: Type.STRING },
              exercises: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    points: { type: Type.NUMBER },
                    statement: { type: Type.STRING },
                    solution: { type: Type.STRING },
                  },
                  required: ['title', 'points', 'statement', 'solution'],
                },
              },
            },
            required: ['title', 'totalScore', 'instructions', 'exercises'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      console.error('Error generating evaluation:', err);
      const message =
        err instanceof Error ? err.message : 'Erreur lors de la génération de l’évaluation par l’IA.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SYNAPSE COACH server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
