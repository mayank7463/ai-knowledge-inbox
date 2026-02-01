# AI Knowledge Inbox

A minimal RAG (Retrieval-Augmented Generation) powered web application that lets users save text notes and URLs, then ask questions about their saved content using AI-powered semantic search.

##  Features

### Functional Requirements 

#### 1. Content Ingestion
- Add text notes (plain text)
- Add URLs (fetch page content server-side)
- Store raw content with metadata (timestamp, source type)
- No authentication needed (single-user fine)

#### 2. Semantic Search + RAG
- Chunking strategy (simple, intentional)
- Embeddings generation (OpenAI `text-embedding-3-small`)
- Vector storage (in-memory sqlite or lightweight DB)
- Enter a question and retrieve top relevant chunks
- Pass context + question to LLM
- Return answer with cited sources

#### 3. Frontend
- Add note / URL input
- List saved items
- Ask question interface
- Display answer + source snippets
- React with hooks, reasonable state management
- Clarity over beauty (improved with modern UI)

#### 4. API Design
- POST /ingest (text notes)
- GET /items (list all items)
- POST /query (ask questions)
- POST /ingest/url (add URLs)
- DELETE /items (clear all items)
- Evaluate request/response shape, error handling, input validation, naming sanity

### Non-Functional Expectations 

#### Tradeoff Awareness
- Chunking approach rationale
- Vector store choice
- What breaks at scale
- Production changes

#### Debuggability
- Structured logging
- Clear error messages
- Sensible HTTP status codes

#### Code Quality
- Separation of concerns
- No god files
- No copy-paste soup
- Clear naming

### Tech Constraints 

**Backend:** Node + Express or FastAPI
- Using Node + Express

**OpenAI or equivalent API:**
- Using OpenAI API for embeddings and chat completion

**SQLite or in-memory / simple vector store:**
- Using better-sqlite3 for storage

**Frontend:** React, Tailwind optional, shadcn optional
- Using React with Tailwind CSS styling

**Avoid:**
- No full auth systems
- No Kubernetes theater
- No overengineering infra

##  Setup Instructions

### Prerequisites
- Node.js 16+ installed
- OpenAI API key

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
```

4. Start the server:
```bash
npm start
```

Server will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

App will open at `http://localhost:3000`

## Project Structure

```
ai-knowledge-inbox/
├── backend/
│   ├── server.js          # Express server with all endpoints
│   ├── knowledge.db       # SQLite database (auto-created)
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AddItemForm.js    # Text/URL input form
│   │   │   ├── ItemList.js       # Display saved items
│   │   │   └── QueryInterface.js # AI question interface
│   │   ├── services/
│   │   │   └── api.js            # API client
│   │   ├── App.js                # Main app component
│   │   └── App.css               # Styles
│   └── package.json
└── README.md
```

##  Usage

1. **Add Content:**
   - Type or paste text notes in the "Text Notes" section
   - Add URLs in the "Web URLs" section (content will be fetched automatically)

2. **View Library:**
   - All saved items appear in the "Knowledge Library" on the right
   - See source type (text/url), timestamp, and content preview

3. **Ask Questions:**
   - Use the "Ask Questions" section to query your knowledge base
   - AI will search through your content and provide answers with cited sources

4. **Clear Data:**
   - Use "Clear All" button to delete all stored items

## 🔧 API Endpoints

### POST /ingest
Add a text note
```json
{
  "content": "Your note content here"
}
```

### POST /ingest/url
Add a URL
```json
{
  "url": "https://example.com/article"
}
```

### GET /items
Get all stored items
```json
[
  {
    "id": 1,
    "content": "...",
    "source_type": "text",
    "source_url": null,
    "timestamp": "2026-01-31T..."
  }
]
```

### POST /query
Ask a question
```json
{
  "question": "What are the main topics?"
}
```

Response:
```json
{
  "answer": "Based on the content...",
  "sources": [
    {
      "id": 1,
      "content": "...",
      "source_type": "text",
      "similarity": "0.856"
    }
  ]
}
```

### DELETE /items
Clear all items
```json
{
  "message": "All items deleted successfully",
  "deletedCount": 5
}
```

## UI Features

- Modern gradient design with smooth animations
- Responsive layout (mobile-friendly)
- Loading states and error handling
- Success/error feedback messages
- Source citation with similarity scores
- Timestamp display (relative time)
- Empty states with helpful guidance

## Technical Decisions

### Chunking Strategy
- Simple sentence-based chunking with max 500 characters
- Intentional trade-off: simplicity over perfect context preservation
- Works well for most content types

### Vector Storage
- Using SQLite with JSON-serialized embeddings
- In-memory cosine similarity calculation
- Simple, reliable, no external dependencies

### Scalability Considerations
- Current approach works for ~1000s of items
- For production scale:
  - Switch to dedicated vector DB (Pinecone, Weaviate)
  - Add pagination/lazy loading
  - Implement caching layer
  - Add rate limiting

### Error Handling
- Input validation on both frontend and backend
- Structured error messages
- Proper HTTP status codes
- User-friendly error display


## Author

Built as part of Turium AI interview assignment