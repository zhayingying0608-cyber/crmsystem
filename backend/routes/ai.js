const express = require('express');
const router = express.Router();
const axios = require('axios');
const { toolDefinitions, executeToolCall } = require('../utils/aiTools');

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.siliconflow.cn';
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'Qwen/Qwen3-235B-A22B-Instruct';
const FIRST_PASS_TIMEOUT = 60000;
const STREAM_TIMEOUT = 90000;

const SYSTEM_PROMPT = `你是一个专业的CRM系统AI助手，服务于一家汽车行业制造企业。你可以帮助用户查询和分析客户关系管理系统中的数据。

你的能力包括：
1. 查询客户信息（按名称、类型、行业、等级筛选）
2. 查询订单数据（按状态、日期、金额筛选）
3. 查询销售统计（按时间段汇总销售额、订单数等）
4. 查询产品信息（汽配产品：发动机、传动、制动、悬挂、电气、滤清、车身、冷却、排气）
5. 查询销售机会（销售漏斗各阶段数据）
6. 查询员工业绩（客户数、订单数、销售额）

回复规范：
- 用中文回复，语言简洁专业
- 查询结果用 Markdown 表格展示，便于阅读
- 金额单位为人民币（元），大金额用万元表示
- 日期格式用 YYYY-MM-DD
- 如果数据为空，礼貌告知并给出可能的原因或建议
- 适当给出数据分析和业务建议`;

const TOOL_TRIGGER_PATTERN = /客户|订单|销售|业绩|产品|商机|漏斗|员工|统计|查询|多少|哪些|本月|本周|今天|金额|回款|合同/;

// POST /api/ai/chat
router.post('/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ message: '消息内容不能为空' });
    }

    if (!DEEPSEEK_API_KEY || DEEPSEEK_API_KEY === 'your_siliconflow_api_key_here') {
      return res.status(500).json({ message: 'API Key 未配置，请在 .env 文件中设置 DEEPSEEK_API_KEY' });
    }

    // 构建完整消息列表
    const fullMessages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.slice(-20) // 限制最近20条对话
    ];
    const latestUserContent = [...messages].reverse().find((message) => message.role === 'user')?.content || '';
    const shouldUseTools = TOOL_TRIGGER_PATTERN.test(latestUserContent);

    let assistantMessage = null;

    // 如果有 tool_calls，执行工具调用后再请求最终回复
    if (shouldUseTools) {
      const firstResponse = await axios.post(
        `${DEEPSEEK_BASE_URL}/v1/chat/completions`,
        {
          model: DEEPSEEK_MODEL,
          messages: fullMessages,
          tools: toolDefinitions,
          tool_choice: 'auto',
          stream: false
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
          },
          timeout: FIRST_PASS_TIMEOUT
        }
      );

      const firstChoice = firstResponse.data.choices[0];
      assistantMessage = firstChoice.message;
    }

    if (assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0) {
      const toolMessages = [];

      for (const toolCall of assistantMessage.tool_calls) {
        const { name, arguments: argsStr } = toolCall.function;
        let args;
        try {
          args = JSON.parse(argsStr);
        } catch {
          args = {};
        }

        console.log(`AI Tool Call: ${name}`, args);

        try {
          const result = await executeToolCall(name, args);
          toolMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result)
          });
        } catch (err) {
          console.error(`Tool execution error (${name}):`, err.message);
          toolMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify({ error: `查询失败: ${err.message}` })
          });
        }
      }

      // 第二次调用：流式，带上工具结果生成最终回复
      const secondMessages = [
        ...fullMessages,
        assistantMessage,
        ...toolMessages
      ];

      const streamResponse = await axios.post(
        `${DEEPSEEK_BASE_URL}/v1/chat/completions`,
        {
          model: DEEPSEEK_MODEL,
          messages: secondMessages,
          stream: true
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
          },
          responseType: 'stream',
          timeout: STREAM_TIMEOUT
        }
      );

      // SSE 流式返回
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      streamResponse.data.on('data', (chunk) => {
        const lines = chunk.toString().split('\n').filter(line => line.trim());
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              res.write('data: [DONE]\n\n');
            } else {
              res.write(`data: ${data}\n\n`);
            }
          }
        }
      });

      streamResponse.data.on('end', () => {
        res.end();
      });

      streamResponse.data.on('error', (err) => {
        console.error('Stream error:', err);
        res.write(`data: ${JSON.stringify({ error: '流式传输错误' })}\n\n`);
        res.end();
      });

    } else {
      // 无 tool_calls，直接流式返回普通回复
      const streamResponse = await axios.post(
        `${DEEPSEEK_BASE_URL}/v1/chat/completions`,
        {
          model: DEEPSEEK_MODEL,
          messages: fullMessages,
          stream: true
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
          },
          responseType: 'stream',
          timeout: STREAM_TIMEOUT
        }
      );

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      streamResponse.data.on('data', (chunk) => {
        const lines = chunk.toString().split('\n').filter(line => line.trim());
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              res.write('data: [DONE]\n\n');
            } else {
              res.write(`data: ${data}\n\n`);
            }
          }
        }
      });

      streamResponse.data.on('end', () => {
        res.end();
      });

      streamResponse.data.on('error', (err) => {
        console.error('Stream error:', err);
        res.write(`data: ${JSON.stringify({ error: '流式传输错误' })}\n\n`);
        res.end();
      });
    }

  } catch (error) {
    console.error('AI chat error:', error.message);

    if (error.response) {
      console.error('API response status:', error.response.status);
      console.error('API response data:', JSON.stringify(error.response.data));
      const status = error.response.status;
      const detail = error.response.data?.message || error.response.data?.error?.message || '';
      if (status === 401) {
        return res.status(401).json({ message: 'API Key 无效' });
      }
      if (status === 429) {
        return res.status(429).json({ message: 'API 调用频率超限，请稍后再试' });
      }
      return res.status(status).json({ message: `AI 服务异常(${status}): ${detail || error.message}` });
    }

    res.status(500).json({ message: `AI 服务异常: ${error.message}` });
  }
});

module.exports = router;
