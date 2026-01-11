#!/usr/bin/env node

import { spawn } from 'child_process';
import { createInterface } from 'readline';

const mcpServer = spawn('node', ['build/index.js'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    VIBEBUFF_API_URL: 'https://vibebuff.dev/api'
  }
});

const rl = createInterface({
  input: mcpServer.stdout,
  crlfDelay: Infinity
});

let responses = [];

rl.on('line', (line) => {
  try {
    const data = JSON.parse(line);
    responses.push(data);
  } catch (e) {
    console.error('Non-JSON output:', line);
  }
});

mcpServer.stderr.on('data', (data) => {
  console.error('Server stderr:', data.toString());
});

function sendRequest(request) {
  return new Promise((resolve) => {
    const currentLength = responses.length;
    mcpServer.stdin.write(JSON.stringify(request) + '\n');
    
    const checkResponse = setInterval(() => {
      if (responses.length > currentLength) {
        clearInterval(checkResponse);
        resolve(responses[responses.length - 1]);
      }
    }, 100);
    
    setTimeout(() => {
      clearInterval(checkResponse);
      resolve(null);
    }, 5000);
  });
}

async function runTests() {
  console.log('🧪 Testing VibeBuff MCP Server\n');
  
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  console.log('1️⃣  Testing list_tools...');
  const toolsResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list'
  });
  
  if (toolsResponse?.result?.tools) {
    console.log(`✅ Found ${toolsResponse.result.tools.length} tools:`);
    toolsResponse.result.tools.forEach(tool => {
      console.log(`   - ${tool.name}: ${tool.description.substring(0, 60)}...`);
    });
  } else {
    console.log('❌ Failed to list tools');
  }
  
  console.log('\n2️⃣  Testing list_resources...');
  const resourcesResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 2,
    method: 'resources/list'
  });
  
  if (resourcesResponse?.result?.resources) {
    console.log(`✅ Found ${resourcesResponse.result.resources.length} resources:`);
    resourcesResponse.result.resources.forEach(resource => {
      console.log(`   - ${resource.name} (${resource.uri})`);
    });
  } else {
    console.log('❌ Failed to list resources');
  }
  
  console.log('\n3️⃣  Testing list_prompts...');
  const promptsResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'prompts/list'
  });
  
  if (promptsResponse?.result?.prompts) {
    console.log(`✅ Found ${promptsResponse.result.prompts.length} prompts:`);
    promptsResponse.result.prompts.forEach(prompt => {
      console.log(`   - ${prompt.name}: ${prompt.description}`);
    });
  } else {
    console.log('❌ Failed to list prompts');
  }
  
  console.log('\n4️⃣  Testing recommend_stack tool...');
  const stackResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: {
      name: 'recommend_stack',
      arguments: {
        projectDescription: 'A real-time chat application with user authentication',
        budget: 'low',
        scale: 'startup'
      }
    }
  });
  
  if (stackResponse?.result?.content?.[0]?.text) {
    console.log('✅ Stack recommendation received:');
    console.log(stackResponse.result.content[0].text.substring(0, 200) + '...');
  } else {
    console.log('❌ Failed to get stack recommendation');
  }
  
  console.log('\n5️⃣  Testing search_tools...');
  const searchResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'search_tools',
      arguments: {
        query: 'react',
        limit: 3
      }
    }
  });
  
  if (searchResponse?.result?.content?.[0]?.text) {
    console.log('✅ Search results received:');
    console.log(searchResponse.result.content[0].text.substring(0, 150) + '...');
  } else {
    console.log('❌ Failed to search tools');
  }
  
  console.log('\n6️⃣  Testing get_categories...');
  const categoriesResponse = await sendRequest({
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'get_categories',
      arguments: {
        includeTools: true
      }
    }
  });
  
  if (categoriesResponse?.result?.content?.[0]?.text) {
    console.log('✅ Categories received:');
    console.log(categoriesResponse.result.content[0].text.substring(0, 200) + '...');
  } else {
    console.log('❌ Failed to get categories');
  }
  
  console.log('\n✨ Test suite completed!\n');
  
  mcpServer.kill();
  process.exit(0);
}

runTests().catch((error) => {
  console.error('Test error:', error);
  mcpServer.kill();
  process.exit(1);
});
