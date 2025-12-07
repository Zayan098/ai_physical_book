// This script processes the documentation files and generates embeddings
// In a real implementation, this would run as part of the build process

import fs from 'fs';
import path from 'path';

// Function to extract text content from markdown files
const extractTextFromMarkdown = (markdown: string): string => {
  // Remove markdown formatting but keep the text content
  return markdown
    // Remove headers
    .replace(/^#+\s+(.*)$/gm, '$1')
    // Remove bold/italic formatting
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, '$1')
    .replace(/_{1,2}([^_]+)_{1,2}/g, '$1')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    // Remove links but keep link text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // Remove images
    .replace(/!\[[^\]]+\]\([^)]+\)/g, '')
    // Remove blockquotes
    .replace(/^>\s+(.*)$/gm, '$1')
    // Remove list markers
    .replace(/^[\s]*[*+-]\s+(.*)$/gm, '$1')
    .replace(/^[\s]*\d+\.\s+(.*)$/gm, '$1')
    // Clean up extra whitespace
    .replace(/\s+/g, ' ')
    .trim();
};

// Read all markdown files from the docs directory
const readDocsDirectory = (docsPath: string): Array<{id: string, title: string, content: string, path: string}> => {
  const documents: Array<{id: string, title: string, content: string, path: string}> = [];

  const processDirectory = (currentPath: string, relativePath: string = '') => {
    const items = fs.readdirSync(currentPath);

    for (const item of items) {
      const fullPath = path.join(currentPath, item);
      const relativeItemPath = path.join(relativePath, item).replace(/\\/g, '/');

      if (fs.statSync(fullPath).isDirectory()) {
        // Recursively process subdirectories
        processDirectory(fullPath, relativeItemPath);
      } else if (item.endsWith('.md') || item.endsWith('.mdx')) {
        // Process markdown files
        const content = fs.readFileSync(fullPath, 'utf-8');
        const textContent = extractTextFromMarkdown(content);

        // Try to extract title from frontmatter or first heading
        let title = 'Untitled';
        const titleMatch = content.match(/^title:\s*(.*)$/m) || content.match(/^#\s+(.*)$/m);
        if (titleMatch) {
          title = titleMatch[1].replace(/^["']|["']$/g, ''); // Remove quotes if present
        }

        documents.push({
          id: relativeItemPath.replace(/\.mdx?$/, ''),
          title,
          content: textContent,
          path: relativeItemPath
        });
      }
    }
  };

  processDirectory(docsPath);
  return documents;
};

// Generate embeddings for documents
const generateEmbeddings = (documents: Array<{id: string, title: string, content: string, path: string}>) => {
  return documents.map(doc => ({
    ...doc,
    // In a real implementation, we'd use a proper embedding model
    // For now, we'll create a simple numeric representation
    embedding: createSimpleEmbedding(`${doc.title} ${doc.content}`)
  }));
};

// Simple embedding function (in reality, you'd use a proper ML model)
const createSimpleEmbedding = (text: string): number[] => {
  // Normalize text
  const normalizedText = text.toLowerCase().replace(/[^\w\s]/g, '');
  const words = normalizedText.split(/\s+/).filter(word => word.length > 0);

  // Create a simple frequency-based embedding (16-dimensional)
  const embedding = new Array(16).fill(0);

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    // Create a hash of the word
    let hash = 0;
    for (let j = 0; j < word.length; j++) {
      hash = ((hash << 5) - hash) + word.charCodeAt(j);
      hash |= 0; // Convert to 32bit integer
    }

    // Distribute the hash across the embedding vector
    for (let k = 0; k < embedding.length; k++) {
      embedding[k] = (embedding[k] + (hash >> k)) % 1000;
    }
  }

  // Normalize the embedding
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum * sum, 0));
  if (magnitude > 0) {
    return embedding.map(val => val / magnitude);
  }

  return embedding;
};

// Calculate cosine similarity between two embeddings
const cosineSimilarity = (a: number[], b: number[]): number => {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }

  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);

  if (magnitudeA === 0 || magnitudeB === 0) return 0;

  return dotProduct / (magnitudeA * magnitudeB);
};

// Search for similar documents
export const searchDocuments = (query: string, documents: Array<{id: string, title: string, content: string, path: string, embedding: number[]}>, topK: number = 3) => {
  const queryEmbedding = createSimpleEmbedding(query);

  // Calculate similarity scores
  const similarities = documents.map(doc => ({
    doc,
    similarity: cosineSimilarity(queryEmbedding, doc.embedding)
  }));

  // Sort by similarity and return top K
  return similarities
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK)
    .map(item => item.doc);
};

// Process documentation and generate searchable embeddings
export const processDocumentation = (docsPath: string) => {
  const rawDocuments = readDocsDirectory(docsPath);
  return generateEmbeddings(rawDocuments);
};

// For use in Node.js environment during build
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    processDocumentation,
    searchDocuments,
    extractTextFromMarkdown
  };
}