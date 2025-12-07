// Define the structure for our documents
interface DocumentChunk {
  id: string;
  content: string;
  title: string;
  path: string;
  embedding: number[]; // Pre-computed embedding
}

// State to cache loaded embeddings
let cachedEmbeddings: DocumentChunk[] | null = null;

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

// Create embedding for query text (should match the algorithm used during generation)
const createQueryEmbedding = (text: string): number[] => {
  // Normalize text
  const normalizedText = text.toLowerCase().replace(/[^\w\s]/g, '');
  const words = normalizedText.split(/\s+/).filter(word => word.length > 0);

  // Create a simple frequency-based embedding (matching the generation algorithm)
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

// Load embeddings from the static directory
const loadEmbeddings = async (): Promise<DocumentChunk[]> => {
  if (cachedEmbeddings) {
    return cachedEmbeddings;
  }

  try {
    // In a real deployment, this would fetch from the static directory
    // For now, we'll return a default set of documents
    const response = await fetch('/embeddings/embeddings.json');
    if (!response.ok) {
      throw new Error(`Failed to load embeddings: ${response.status} ${response.statusText}`);
    }
    const embeddings = await response.json();
    cachedEmbeddings = embeddings;
    return embeddings;
  } catch (error) {
    console.warn('Failed to load embeddings from server, using fallback data:', error);

    // Fallback data for development
    const fallbackDocs: DocumentChunk[] = [
      {
        id: 'module1-intro',
        title: 'Introduction to Physical AI',
        path: '/module1/intro',
        content: `Introduction to Physical AI and Humanoid Robots. This textbook covers fundamental concepts in robotics, artificial intelligence, and their intersection in creating embodied AI systems. Topics include ROS 2 architecture, sensor fusion, control systems, and humanoid robotics applications.`,
        embedding: Array(16).fill(0.1) // Placeholder embedding
      },
      {
        id: 'module1-lesson1',
        title: 'ROS 2 Architecture and Concepts',
        path: '/module1/lesson1',
        content: `Lesson 1: ROS 2 Architecture and Concepts. This lesson introduces the fundamental architecture of ROS 2 and explains how it differs from ROS 1. Understanding the architecture is crucial for effectively designing Physical AI systems. Key concepts include nodes, which are processes that perform computation and are the fundamental building blocks of a ROS system. In Physical AI applications, nodes might represent sensor drivers, control algorithms, perception systems, and planning modules. Topics enable asynchronous communication between nodes through a publish/subscribe model. Messages are the data structures exchanged between nodes. Services provide synchronous request/response communication between nodes, useful for operations that require immediate responses. Actions are used for long-running tasks that require feedback and the ability to cancel operations.`,
        embedding: Array(16).fill(0.2) // Placeholder embedding
      },
      {
        id: 'module1-lesson2',
        title: 'DDS and Quality of Service',
        path: '/module1/lesson2',
        content: `Lesson 2: DDS and Quality of Service. ROS 2 uses DDS (Data Distribution Service) as its underlying communication middleware, providing Quality of Service (QoS) configurable policies for reliability, durability, and other communication aspects. Discovery provides automatic discovery of nodes in the network. Language Independence supports multiple programming languages. Platform Independence works across different operating systems and hardware platforms. In Physical AI and humanoid robotics, this architecture enables modular design where different components can be developed independently, scalability where additional sensors or computational units can be easily integrated, fault tolerance where components can be restarted independently, and distributed computing where processing can be distributed across multiple computers.`,
        embedding: Array(16).fill(0.3) // Placeholder embedding
      }
    ];

    cachedEmbeddings = fallbackDocs;
    return fallbackDocs;
  }
};

// Search for relevant documents based on the query
export const searchDocuments = async (query: string, topK: number = 3): Promise<DocumentChunk[]> => {
  const embeddings = await loadEmbeddings();
  const queryEmbedding = createQueryEmbedding(query);

  // Calculate similarity scores for all documents
  const similarities = embeddings.map(doc => {
    const similarity = cosineSimilarity(queryEmbedding, doc.embedding);
    return { doc, similarity };
  });

  // Sort by similarity and return top K results
  return similarities
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK)
    .map(item => item.doc);
};

// Generate a response based on the query and retrieved documents
export const generateResponse = async (query: string): Promise<string> => {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 800));

  const relevantDocs = await searchDocuments(query);

  if (relevantDocs.length === 0) {
    return "I couldn't find specific information about this topic in the textbook. Please check the relevant modules or ask about a different topic.";
  }

  // Combine the content of relevant documents
  const context = relevantDocs
    .map(doc => `From "${doc.title}": ${doc.content}`)
    .join('\n\n');

  // In a real implementation, this would be handled by an LLM
  // For now, we'll create a synthesized response based on the retrieved context
  return `Based on the textbook content:\n\n${context}\n\nThis information is from the Physical AI and Humanoid Robots textbook. For more detailed information, please refer to the specific modules mentioned above.`;
};

// Load all documents (in a real implementation, this would be pre-computed and loaded efficiently)
export const loadDocuments = async (): Promise<DocumentChunk[]> => {
  return await loadEmbeddings();
};