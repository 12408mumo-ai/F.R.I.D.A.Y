export async function routeCommand(text, config, apiKey = '') {
  if (apiKey) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-latest',
          max_tokens: 180,
          system: `Return ONLY JSON: {"action":"click|roam|listen","target":"${Object.keys(config.targets).join('|')}","speech":"short reply"}`,
          messages: [{ role: 'user', content: text }]
        })
      });
      const data = await res.json();
      return JSON.parse(data.content[0].text);
    } catch (_) {}
  }

  const q = text.toLowerCase();
  if (q.includes('walk around') || q.includes('roam')) {
    return { action: 'roam', target: null, speech: 'Taking a quick walk around the screen.' };
  }
  if (q.includes('new tab') || q.includes('open a tab')) {
    return { action: 'click', target: 'new_tab_button', speech: 'Opening a new tab for you.' };
  }
  if (q.includes('close')) {
    return { action: 'click', target: 'close_tab_button', speech: 'Closing this tab.' };
  }
  if (q.includes('gmail')) {
    return { action: 'click', target: 'gmail_bookmark', speech: 'Opening Gmail.' };
  }
  return { action: 'speak', target: null, speech: 'Standing by.' };
}
