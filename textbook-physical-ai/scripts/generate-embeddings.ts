#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { processDocumentation } from '../src/utils/docProcessorNode.js';

// Define the paths
const DOCS_PATH = './docs';
const OUTPUT_PATH = './static/embeddings';
const OUTPUT_FILE = 'embeddings.json';

// Create output directory if it doesn't exist
if (!fs.existsSync(OUTPUT_PATH)) {
  fs.mkdirSync(OUTPUT_PATH, { recursive: true });
}

console.log('Processing documentation files...');

try {
  // Process the documentation
  const embeddings = processDocumentation(DOCS_PATH);

  // Write embeddings to file
  const outputPath = path.join(OUTPUT_PATH, OUTPUT_FILE);
  fs.writeFileSync(outputPath, JSON.stringify(embeddings, null, 2));

  console.log(`Successfully processed ${embeddings.length} documents`);
  console.log(`Embeddings saved to ${outputPath}`);

  // Also create a simple metadata file
  const metadata = {
    createdAt: new Date().toISOString(),
    documentCount: embeddings.length,
    paths: embeddings.map(doc => doc.path)
  };

  fs.writeFileSync(
    path.join(OUTPUT_PATH, 'metadata.json'),
    JSON.stringify(metadata, null, 2)
  );

  console.log('Metadata saved successfully');
} catch (error) {
  console.error('Error processing documentation:', error);
  process.exit(1);
}