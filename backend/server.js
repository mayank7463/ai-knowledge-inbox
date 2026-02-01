import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import OpenAI from 'openai';
import axios from 'axios';
import * as cheerio from 'cheerio';
import 'dotenv/config';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

const db = new Database(join(__dirname, 'knowledge.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    content TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK(source_type IN ('text', 'url')),
    source_url TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    embedding TEXT
  )
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_source_type ON items(source_type);
  CREATE INDEX IF NOT EXISTS idx_timestamp ON items(timestamp DESC);
`);

console.log('Database initialized successfully');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

if (!process.env.OPENAI_API_KEY) {
  console.error('ERROR: OPENAI_API_KEY is not set in environment variables');
  process.exit(1);
}


async function generateEmbedding(text) {
  try {
    if (!text || text.trim().length === 0) {
      throw new Error('Text cannot be empty');
    }

    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text.substring(0, 8000),
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error('Error generating embedding:', error.message);
    return null;
  }
}


async function fetchUrlContent(url) {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      maxRedirects: 5,
      headers: { 
        'User-Agent': 'Mozilla/5.0 (compatible; KnowledgeInboxBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });

    if (!response.data) {
      throw new Error('No content received from URL');
    }

    const $ = cheerio.load(response.data);
    
    $('script, style, nav, footer, header, iframe, noscript').remove();
    
    let text = '';
    const mainContent = $('main, article, .content, .post, #content').first();
    
    if (mainContent.length) {
      text = mainContent.text();
    } else {
      text = $('body').text();
    }
    
    text = text
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .trim()
      .substring(0, 5000);

    if (!text || text.length < 50) {
      throw new Error('Insufficient content extracted from URL');
    }

    return text;
  } catch (error) {
    if (error.code === 'ENOTFOUND') {
      throw new Error('URL not found or unreachable');
    } else if (error.code === 'ETIMEDOUT') {
      throw new Error('Request timed out');
    } else if (error.response?.status === 404) {
      throw new Error('Page not found (404)');
    } else if (error.response?.status === 403) {
      throw new Error('Access forbidden (403)');
    } else {
      throw new Error(`Failed to fetch URL: ${error.message}`);
    }
  }
}


function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}


function chunkText(text, maxChunkSize = 500) {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  const chunks = [];
  let currentChunk = '';
  
  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChunkSize && currentChunk) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += sentence;
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk.trim());
  }
  
  return chunks.length > 0 ? chunks : [text];
}


function validateTextInput(content) {
  if (!content || typeof content !== 'string') {
    return { valid: false, error: 'Content must be a non-empty string' };
  }
  
  const trimmed = content.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'Content cannot be empty' };
  }
  
  if (trimmed.length < 10) {
    return { valid: false, error: 'Content must be at least 10 characters' };
  }
  
  if (trimmed.length > 50000) {
    return { valid: false, error: 'Content too large (max 50,000 characters)' };
  }
  
  return { valid: true, content: trimmed };
}

function validateUrlInput(url) {
  if (!url || typeof url !== 'string') {
    return { valid: false, error: 'URL must be a non-empty string' };
  }
  
  try {
    const urlObj = new URL(url);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { valid: false, error: 'URL must use HTTP or HTTPS protocol' };
    }
    return { valid: true, url: url };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}


app.post('/ingest', async (req, res) => {
  try {
    const validation = validateTextInput(req.body.content);
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const content = validation.content;
    

    const embedding = await generateEmbedding(content);
    if (!embedding) {
      return res.status(500).json({ error: 'Failed to generate embedding for content' });
    }
    
    const embeddingStr = JSON.stringify(embedding);


    const stmt = db.prepare(`
      INSERT INTO items (content, source_type, embedding)
      VALUES (?, 'text', ?)
    `);

    const result = stmt.run(content, embeddingStr);

    console.log(`Text note added with ID: ${result.lastInsertRowid}`);

    res.status(201).json({
      id: result.lastInsertRowid,
      content,
      source_type: 'text',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in /ingest:', error);
    res.status(500).json({ 
      error: 'Failed to save note', 
      details: error.message 
    });
  }
});

app.post('/ingest/url', async (req, res) => {
  try {
    const validation = validateUrlInput(req.body.url);
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const url = validation.url;
    console.log(`Fetching content from: ${url}`);
    const content = await fetchUrlContent(url);

    const embedding = await generateEmbedding(content);
    if (!embedding) {
      return res.status(500).json({ error: 'Failed to generate embedding for URL content' });
    }
    
    const embeddingStr = JSON.stringify(embedding);
    const stmt = db.prepare(`
      INSERT INTO items (content, source_type, source_url, embedding)
      VALUES (?, 'url', ?, ?)
    `);

    const result = stmt.run(content, url, embeddingStr);

    console.log(`URL added with ID: ${result.lastInsertRowid}`);

    res.status(201).json({
      id: result.lastInsertRowid,
      content: content.substring(0, 200) + '...',
      source_type: 'url',
      source_url: url,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in /ingest/url:', error);
    res.status(500).json({ 
      error: 'Failed to fetch and save URL', 
      details: error.message 
    });
  }
});

app.get('/items', (req, res) => {
  try {
    const items = db.prepare(`
      SELECT id, content, source_type, source_url, timestamp
      FROM items
      ORDER BY timestamp DESC
    `).all();
    
    console.log(`Retrieved ${items.length} items`);
    res.json(items);
  } catch (error) {
    console.error('Error in /items:', error);
    res.status(500).json({ 
      error: 'Failed to fetch items', 
      details: error.message 
    });
  }
});


app.delete('/items', (req, res) => {
  try {
    const result = db.prepare('DELETE FROM items').run();
    
    console.log(`Deleted ${result.changes} items`);
    
    res.json({ 
      message: 'All items deleted successfully', 
      deletedCount: result.changes 
    });
  } catch (error) {
    console.error('Error deleting items:', error);
    res.status(500).json({ 
      error: 'Failed to delete items', 
      details: error.message 
    });
  }
});


app.post('/query', async (req, res) => {
  try {
    const { question } = req.body;
    
    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      return res.status(400).json({ error: 'Question is required and must be non-empty' });
    }

    if (question.trim().length < 3) {
      return res.status(400).json({ error: 'Question must be at least 3 characters' });
    }

    console.log(`Processing query: "${question}"`);

    const questionEmbedding = await generateEmbedding(question);
    if (!questionEmbedding) {
      return res.status(500).json({ error: 'Failed to generate question embedding' });
    }

    const items = db.prepare(`
      SELECT id, content, source_type, source_url, embedding
      FROM items
      WHERE embedding IS NOT NULL
    `).all();

    if (items.length === 0) {
      return res.json({
        answer: "I don't have any knowledge items to answer your question. Please add some notes or URLs first.",
        sources: []
      });
    }

    const rankedItems = items
      .map(item => {
        try {
          return {
            ...item,
            embedding: JSON.parse(item.embedding),
            similarity: cosineSimilarity(questionEmbedding, JSON.parse(item.embedding))
          };
        } catch (error) {
          console.error(`Error parsing embedding for item ${item.id}`);
          return null;
        }
      })
      .filter(item => item !== null)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 5);

    console.log(`Top similarity scores: ${rankedItems.slice(0, 3).map(i => i.similarity.toFixed(3)).join(', ')}`);

    const context = rankedItems
      .map((item, idx) => `[${idx + 1}] ${item.content}`)
      .join('\n\n');

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that answers questions based on the provided context. Always cite your sources using [1], [2], etc. If the context doesn't contain enough information to fully answer the question, say so and provide the best answer you can based on what's available."
        },
        {
          role: "user",
          content: `Context:\n${context}\n\nQuestion: ${question}\n\nPlease answer the question based on the context above and cite your sources.`
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    const answer = completion.choices[0].message.content;

    const sources = rankedItems.slice(0, 3).map(item => ({
      id: item.id,
      content: item.content.substring(0, 200) + (item.content.length > 200 ? '...' : ''),
      source_type: item.source_type,
      source_url: item.source_url,
      similarity: item.similarity.toFixed(3)
    }));

    console.log(`Query answered with ${sources.length} sources`);

    res.json({ answer, sources });
  } catch (error) {
    console.error('Error in /query:', error);
    res.status(500).json({ 
      error: 'Failed to process query', 
      details: error.message 
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    database: db.open ? 'connected' : 'disconnected',
    itemsCount: db.prepare('SELECT COUNT(*) as count FROM items').get().count
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error', 
    details: process.env.NODE_ENV === 'development' ? err.message : undefined 
  });
});

process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');
  db.close();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`AI Knowledge Inbox API running on http://localhost:${PORT}`);
  console.log(`Database: ${db.name}`);
  console.log(`Items in database: ${db.prepare('SELECT COUNT(*) as count FROM items').get().count}`);
});