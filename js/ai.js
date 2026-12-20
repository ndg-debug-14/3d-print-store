// AI helper that runs fully in the visitor's browser with WebLLM.
// No account or API key: the model downloads once, is cached by the browser,
// and runs on the device's GPU (needs WebGPU). Nothing is sent to a server.
window.AIHelper = (() => {
  const LIB = 'https://esm.run/@mlc-ai/web-llm@0.2.89';
  // Smallest model in WebLLM's list that still handles Spanish reasonably.
  // f16 is smaller and faster but needs the GPU "shader-f16" feature.
  const MODEL_F16 = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
  const MODEL_F32 = 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC';

  const $ = id => document.getElementById(id);
  let engine = null;
  let busy = false;
  let stock = [];
  const history = [];

  // Facts the model must rely on, because a small model's own knowledge is shaky.
  function systemPrompt() {
    const list = stock.length
      ? stock.map(f => `- ${f.material} ${f.color} (${f.name})`).join('\n')
      : '- (no filaments in stock right now)';
    return `You help family members order 3D prints from Nico, who prints them on a Bambu Lab printer.
Reply in ${lang === 'es' ? 'Spanish' : 'English'}. Keep answers short: 2-4 sentences. Ask one question at a time.
Help them decide: what the object is, its size, where it will be used, which filament, infill and layer height.

Filaments in stock (only recommend these):
${list}

Facts:
- PLA: easiest, rigid, good detail. Best for indoor and decorative things. Softens above about 55 °C (a hot car).
- PETG: stronger and a bit flexible, handles heat, water and outdoor use better than PLA.
- TPU: flexible and rubbery, for phone cases, grips and bumpers.
- ABS/ASA: heat resistant; ASA also resists sunlight outdoors.
- Infill: 10-15% for decoration, 20-30% for normal use, 40% or more for strong parts.
- Layer height: 0.08-0.12 mm fine detail but slow, 0.20 mm standard, 0.28 mm fast and rougher.
If you are not sure about something, say so and suggest asking Nico in the order notes.
Do not talk about prices; Nico sets the price.
Never write links or URLs; you cannot browse the internet. To find an existing model, tell them to press the "Search MakerWorld" button below the chat.`;
  }

  function bubble(role, text) {
    const b = el('div', { class: 'ai-msg ' + role, text });
    $('ai-log').append(b);
    $('ai-log').scrollTop = $('ai-log').scrollHeight;
    return b;
  }

  async function start() {
    const msg = $('ai-msg');
    showMsg(msg, '');
    if (!navigator.gpu) return showMsg(msg, t('aiNoGpu'), 'err');
    const adapter = await navigator.gpu.requestAdapter().catch(() => null);
    if (!adapter) return showMsg(msg, t('aiNoGpu'), 'err');
    const model = adapter.features.has('shader-f16') ? MODEL_F16 : MODEL_F32;

    $('ai-start-box').hidden = true;
    $('ai-progress').hidden = false;
    try {
      const webllm = await import(LIB);
      engine = await webllm.CreateMLCEngine(model, {
        initProgressCallback: p => {
          $('ai-bar').style.width = Math.round((p.progress || 0) * 100) + '%';
          $('ai-progress-text').textContent = t('aiLoading') + ' ' + Math.round((p.progress || 0) * 100) + '%';
        }
      });
    } catch (e) {
      $('ai-progress').hidden = true;
      $('ai-start-box').hidden = false;
      return showMsg(msg, t('aiFailed') + ' (' + (e && e.message ? e.message : e) + ')', 'err');
    }
    $('ai-progress').hidden = true;
    $('ai-chat').hidden = false;
    bubble('assistant', t('aiHello'));
    $('ai-form').q.focus();
  }

  // Stream a reply into a chat bubble (or return it silently when quiet).
  async function ask(messages, target) {
    const chunks = await engine.chat.completions.create({
      messages: [{ role: 'system', content: systemPrompt() }, ...messages],
      stream: true, temperature: 0.4, max_tokens: 300
    });
    let text = '';
    for await (const c of chunks) {
      text += (c.choices[0] && c.choices[0].delta.content) || '';
      if (target) { target.textContent = text; $('ai-log').scrollTop = $('ai-log').scrollHeight; }
    }
    return text.trim();
  }

  function setBusy(v) {
    busy = v;
    $('ai-form').querySelector('button').disabled = v;
    $('ai-use').disabled = v;
    $('ai-search').disabled = v;
  }

  async function send(e) {
    e.preventDefault();
    const input = $('ai-form').q;
    const q = input.value.trim();
    if (!q || busy || !engine) return;
    input.value = '';
    bubble('user', q);
    history.push({ role: 'user', content: q });
    setBusy(true);
    const b = bubble('assistant', '…');
    try {
      // Only the last few turns, so the small model stays fast and on topic.
      const reply = await ask(history.slice(-8), b);
      history.push({ role: 'assistant', content: reply });
    } catch (err) {
      b.textContent = t('aiFailed');
    }
    setBusy(false);
  }

  // Turn the chat into a detailed request and put it in the order form.
  async function useInOrder() {
    if (busy || !engine || !history.length) return showMsg($('ai-msg'), t('aiChatFirst'), 'err');
    setBusy(true);
    showMsg($('ai-msg'), t('aiWriting'));
    try {
      const text = await ask([...history.slice(-8), { role: 'user', content: t('aiSummaryPrompt') }]);
      const form = document.getElementById('order-form');
      const field = form.source.value === 'description' ? form.description : form.notes;
      field.value = field.value.trim() ? field.value.trim() + '\n\n' + text : text;

      // If the text names a stocked filament (material + colour), select it.
      const low = text.toLowerCase();
      const match = stock.find(f => low.includes(f.material.toLowerCase()) && low.includes(f.color.toLowerCase()));
      if (match) {
        const radio = form.querySelector(`input[name=filament][value="${match.id}"]`);
        if (radio) radio.checked = true;
      }
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showMsg($('ai-msg'), t('aiUsed'), 'ok');
    } catch (err) {
      showMsg($('ai-msg'), t('aiFailed'), 'err');
    }
    setBusy(false);
  }

  // Open MakerWorld's own search with keywords the AI picks from the chat.
  async function searchMakerWorld() {
    if (busy || !engine || !history.length) return showMsg($('ai-msg'), t('aiChatFirst'), 'err');
    // Open the tab right away (inside the click), otherwise browsers block it as a pop-up.
    const tab = window.open('', '_blank');
    setBusy(true);
    let words = '';
    try {
      words = await ask([...history.slice(-8), { role: 'user', content:
        'Give 2 to 4 English search keywords for the object we discussed, to search on MakerWorld. Reply with only the keywords, no punctuation.' }]);
      words = words.replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 5).join(' ');
    } catch (err) { /* fall back to the last message below */ }
    if (!words) words = history.filter(m => m.role === 'user').pop().content.slice(0, 60);
    const url = 'https://makerworld.com/en/search/models?keyword=' + encodeURIComponent(words);
    if (tab) { tab.opener = null; tab.location.href = url; } else { window.open(url, '_blank', 'noopener'); }
    showMsg($('ai-msg'), t('aiSearched').replace('{w}', words), 'ok');
    setBusy(false);
  }

  $('ai-start').addEventListener('click', start);
  $('ai-form').addEventListener('submit', send);
  $('ai-use').addEventListener('click', useInOrder);
  $('ai-search').addEventListener('click', searchMakerWorld);

  return { setFilaments(list) { stock = list; } };
})();
