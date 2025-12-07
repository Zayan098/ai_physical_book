---
title: RAG Chatbot Integration
sidebar_position: 100
description: Documentation for the RAG chatbot integrated into the Physical AI textbook
---

# RAG Chatbot Integration

This document explains the implementation of the Retrieval-Augmented Generation (RAG) chatbot integrated into the Physical AI and Humanoid Robots textbook.

## Overview

The RAG chatbot provides an interactive way for users to ask questions about the textbook content. It retrieves relevant information from the textbook modules and generates contextually appropriate responses.

## Architecture

The chatbot implementation consists of several key components:

1. **Client-side React Component** (`src/components/RAGChatbot/index.tsx`): The main chat interface that appears as a floating widget on all pages
2. **Document Processor** (`src/utils/documentProcessor.ts`): Handles loading embeddings and performing similarity search
3. **Embedding Generator** (`scripts/generate-embeddings.ts`): Processes all markdown files to create searchable embeddings
4. **Docusaurus Plugin**: Integrates the chatbot into all pages via a client module

## How It Works

1. **Document Indexing**: During the build process, all markdown files in the `docs` directory are processed to extract text content and generate embeddings
2. **Similarity Search**: When a user asks a question, the query is converted to an embedding and compared against document embeddings using cosine similarity
3. **Response Generation**: The most relevant documents are used as context to generate a response that references the textbook content

## Features

- **Floating Widget**: Appears on all pages as a fixed-position chat interface
- **Context-Aware Responses**: Answers are based on actual textbook content
- **Fast Retrieval**: Uses pre-computed embeddings for efficient similarity search
- **Responsive Design**: Works well on both desktop and mobile devices

## Implementation Details

### Embedding Generation

The embedding generation process:
1. Extracts text content from markdown files, preserving semantic meaning while removing formatting
2. Creates numeric representations (embeddings) of document content
3. Stores embeddings in `static/embeddings/embeddings.json` for client-side retrieval

### Similarity Algorithm

The system uses cosine similarity between vector representations to find the most relevant content for user queries. The algorithm normalizes text, creates hash-based embeddings, and compares query embeddings with document embeddings.

### Caching

Document embeddings are cached in the browser to avoid repeated network requests for the same content.

## Usage

The chatbot is automatically available on all pages of the textbook. Users can:
- Ask questions about Physical AI, ROS 2, humanoid robots, and related topics
- Receive answers based on the textbook content
- Get references to specific modules and lessons where information can be found

## Extending the Chatbot

To update the chatbot with new content:
1. Add new markdown files to the `docs` directory
2. Run `npm run generate-embeddings` to process the new content
3. Rebuild and deploy the site

## Future Enhancements

Potential improvements to the system:
- Integration with a proper LLM for more sophisticated responses
- Enhanced embedding models for better semantic search
- Chat history persistence
- Support for follow-up questions
- Citation of specific sections in responses