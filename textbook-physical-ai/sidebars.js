// @ts-check

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/**
 * Creating a sidebar enables you to:
 - create an ordered group of docs
 - render a sidebar for each doc of that group
 - provide next/previous navigation

 The sidebars can be generated from the filesystem, or explicitly defined here.

 Create as many sidebars as you want.

 @type {import('@docusaurus/plugin-content-docs').SidebarsConfig}
 */
const sidebars = {
  // Manual sidebar for the Physical AI and Humanoid Robots textbook
  textbookSidebar: [
    {
      type: 'category',
      label: 'Module 1: ROS 2 for Physical AI',
      items: [
        'module1/intro',
        'module1/lesson1',
        'module1/lesson2',
        'module1/lesson3',
        'module1/lesson4',
        'module1/lesson5',
      ],
    },
    {
      type: 'category',
      label: 'Module 2: Mechanics & URDF',
      items: [
        'module2/intro',
        'module2/lesson1',
        'module2/lesson2',
        'module2/lesson3',
        'module2/lesson4',
        'module2/lesson5',
      ],
    },
    {
      type: 'category',
      label: 'Module 3: Perception Systems',
      items: [
        'module3/intro',
        'module3/lesson1',
        'module3/lesson2',
        'module3/lesson3',
        'module3/lesson4',
        'module3/lesson5',
      ],
    },
    {
      type: 'category',
      label: 'Module 4: Motion Control',
      items: [
        'module4/intro',
        'module4/lesson1',
        'module4/lesson2',
        'module4/lesson3',
        'module4/lesson4',
        'module4/lesson5',
      ],
    },
    'chatbot-integration',
  ],
};

export default sidebars;
