'use strict';

const PROJECTS = [
  { id: 1, user_id: 2, name: 'Chatbot API', description: 'FastAPI service that answers customer questions with an OpenAI model.' },
  { id: 2, user_id: 2, name: 'RAG Assistant', description: 'Retrieval-augmented assistant over university documents (LangChain).' },
  { id: 3, user_id: 2, name: 'Image Classifier', description: 'PyTorch model serving with a small Flask API.' },
  { id: 4, user_id: 1, name: 'Admin Sandbox', description: 'Admin test project.' },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert(
      'projects',
      PROJECTS.map((p) => ({ ...p, created_at: now, updated_at: now })),
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('projects', { id: PROJECTS.map((p) => p.id) });
  },
};
