/* Local voice notebook. Text and citations live in the tab; audio blobs live in memory. */
(() => {
  'use strict';
  const storageName = 'creature.voice-desk.v1',
    maxTurns = 24,
    maxChars = 1200,
    maxClip = 2 * 1024 * 1024,
    maxAudio = 4;
  const clips = new Map();
  const examples = [
    {
      id: 'sample-voice-friday',
      date: '2026-10-08T09:10:00',
      question: 'Did I say yes to the Friday install?',
      topic: 'pilot',
    },
    {
      id: 'sample-voice-seats',
      date: '2026-10-08T09:04:00',
      question: 'Did the new tickets put us together?',
      topic: 'seats',
    },
    {
      id: 'sample-voice-deposit',
      date: '2026-10-08T08:52:00',
      question: 'Why are there two deposits for $1,850?',
      topic: 'money',
    },
  ];
  const guides = {
    pilot: {
      match: /\b(inez|bell yard|install(?:ation)?|pilot|friday travel|friday trip)\b/i,
      answer:
        'Inez asked about Friday. Sam wrote down Monday as an alternative and kept the reply for personal review. Dev offered a bench test. The studio still needs someone to confirm the site visit.',
      links: ['pilot-window', 'handoff-decision', 'pilot-dry-run', 'friday-correction'],
    },
    seats: {
      match: /\b(amtrak|rail|train|seats?|tickets?|quiet car|carriage|7q4)\b/i,
      answer:
        'The amended booking keeps the Friday 15:18 departure and Sunday 12:10 return, with Sam and Jo together in seats 8A and 8C. Sam prefers the quiet car for solo reading. Dev’s 15:40 call is still a proposal.',
      links: ['rail-amended', 'rail-context', 'call-slot'],
    },
    money: {
      match:
        /\b(deposits?|heat pump|enclosures?|plover|invoices?|1,?850|DEMO-HVAC-23|DEMO-PO-118)\b/i,
      answer:
        'Two accounts paid $1,850. The household payment reserves the heat pump on DEMO-HVAC-23. Alderfold’s payment goes against Plover Metal order DEMO-PO-118. The work order still leaves the heat-pump appointment open.',
      links: ['pump-deposit', 'pump-order', 'studio-payment', 'enclosure-po'],
    },
    restart: {
      match: /\b(firmware|black screen|warm restart|bench test|power cycle)\b/i,
      answer:
        'Sam saw the panel stay black after a warm restart. Cutting the power brought it back. The later checklist asks Dev to test both restart conditions separately.',
      links: ['firmware-hold', 'pilot-checklist', 'pilot-dry-run'],
    },
    mic: {
      match: /\b(microphone|blue sleeve|borrowed mic|studio mic)\b/i,
      answer:
        'Dev returned the borrowed studio microphone and short cable to drawer three. The recorder belongs to Sam. Its red light can stay on with the microphone unplugged.',
      links: ['mic-return', 'mic-loan', 'recorder-note'],
    },
  };
  const stop = new Set(
    'what where when how which why who did does are can is it the this those them their they there your you with have from about that tell last find some please were get and for she his but our out was like could would should been know sam note notes saved show said'.split(
      ' ',
    ),
  );
  const tokens = (text) =>
    [
      ...new Set(
        String(text)
          .toLowerCase()
          .match(/[\p{L}\p{N}-]{3,}/gu) || [],
      ),
    ].filter((w) => !stop.has(w));
  function answer(question, records) {
    const text = question.trim(),
      evidence = records.filter((r) => !String(r.id).startsWith('voice-'));
    const known = new Set(evidence.map((r) => r.id));
    const guided = Object.values(guides)
      .filter((g) => g.match.test(text))
      .sort((a, b) => {
        // A specific equipment fault is a better answer than the broad pilot topic.
        if (a === guides.restart) return -1;
        if (b === guides.restart) return 1;
        return 0;
      })[0];
    if (guided && guided.links.every((id) => known.has(id)))
      return { answer: guided.answer, links: [...guided.links] };
    const words = tokens(text);
    const ranked = evidence
      .map((r) => {
        const title = new Set(tokens(r.title + ' ' + (r.tags || []).join(' '))),
          body = new Set(tokens(r.body));
        let score = 0,
          matches = 0;
        for (const w of words) {
          if (title.has(w)) {
            score += 3;
            matches++;
          } else if (body.has(w)) {
            score++;
            matches++;
          }
        }
        return {
          r,
          score,
          matches,
          exact: r.id === text || String(r.title).toLowerCase() === text.toLowerCase(),
        };
      })
      .filter((x) => x.exact || (x.matches >= 2 && x.score >= 4))
      .sort((a, b) => Number(b.exact) - Number(a.exact) || b.score - a.score);
    if (!ranked.length)
      return {
        answer:
          'I couldn’t match that question to a record here. Try a name, a booking reference or a phrase from a note.',
        links: [],
      };
    const hit = ranked[0].r,
      quote = String(hit.body).slice(0, 330);
    return {
      answer:
        'The closest record is “' +
        hit.title +
        '”. It reads: ' +
        quote +
        (quote.length < String(hit.body).length ? '…' : ''),
      links: ranked.slice(0, 3).map((x) => x.r.id),
    };
  }
  const historic = examples.map((e) => ({
    ...e,
    mode: 'scripted',
    answer: guides[e.topic].answer,
    links: [...guides[e.topic].links],
  }));
  let turns = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageName));
    if (Array.isArray(saved))
      turns = saved
        .slice(0, maxTurns)
        .filter(
          (t) =>
            t &&
            /^voice-[a-z0-9-]+$/.test(t.id) &&
            ['typed', 'transcribed', 'audio'].includes(t.mode) &&
            typeof t.question === 'string' &&
            typeof t.answer === 'string' &&
            Array.isArray(t.links) &&
            t.links.every((id) => typeof id === 'string') &&
            typeof t.date === 'string',
        );
  } catch {}
  function recent() {
    return [...turns, ...historic].map((t) => ({ ...t, links: [...t.links] }));
  }
  function receipts() {
    return turns.map((t) => ({
      id: t.id,
      title: t.question || 'Voice memo',
      body: t.question || 'A recording saved without a transcript.',
      date: t.date.slice(0, 10),
      kind: 'voice-note',
      area: 'Personal',
      tags: ['voice notebook', 'user submission'],
      provenance:
        t.mode === 'typed'
          ? 'Your typed question'
          : t.mode === 'transcribed'
            ? 'Your recorded question with reviewed transcript'
            : 'Your recorded voice memo',
      links: [...t.links],
    }));
  }
  function notify() {
    try {
      sessionStorage.setItem(storageName, JSON.stringify(turns));
    } catch {}
    document.dispatchEvent(
      new CustomEvent('creature:voice', { bubbles: true, detail: { receipts: receipts() } }),
    );
  }
  function forgetClip(id) {
    const value = clips.get(id);
    if (value) {
      URL.revokeObjectURL(value.url);
      clips.delete(id);
    }
  }
  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => escapes[c]);
  function mount(root, records, { compact = false } = {}) {
    let active = true,
      requesting = false,
      stream = null,
      recorder = null,
      recognizer = null,
      timeLimit = null,
      draft = null,
      draftURL = '',
      ownedSpeech = null;
    const pane = document.createElement('section');
    pane.className = 'cv-voice' + (compact ? ' cv-compact' : '');
    pane.setAttribute('aria-label', 'Voice notebook');
    pane.innerHTML =
      '<h2>Talk to CREATURE</h2><p class="cv-intro">Ask about Sam’s week. Replies use the records on this device.</p>' +
      '<form><label>Your question or transcript<textarea name="question" rows="2" maxlength="' +
      maxChars +
      '" placeholder="Did I say yes to the Friday install?"></textarea></label>' +
      '<div class="cv-actions"><button class="cv-ask" type="submit">Ask</button><button type="button" data-action="record">Record voice</button></div>' +
      '<div class="cv-capture"></div><p class="cv-status" role="status"></p></form><div class="cv-history"></div>';
    root.replaceChildren(pane);
    const form = pane.querySelector('form'),
      input = form.elements.question,
      capture = pane.querySelector('.cv-capture'),
      history = pane.querySelector('.cv-history');
    const recordBtn = pane.querySelector('[data-action=record]'),
      submit = form.querySelector('[type=submit]');
    const archive = new Map(records.map((r) => [r.id, r]));
    function setStatus(value) {
      pane.querySelector('.cv-status').textContent = value;
    }
    function stopTracks() {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    }
    function haltSpeech() {
      if (recognizer) {
        recognizer.onresult = null;
        recognizer.onerror = null;
        try {
          recognizer.abort();
        } catch {}
        recognizer = null;
      }
    }
    function dropDraft() {
      if (draftURL) URL.revokeObjectURL(draftURL);
      draftURL = '';
      draft = null;
      capture.replaceChildren();
    }
    function controls() {
      const recording = recorder?.state === 'recording';
      recordBtn.textContent = recording
        ? 'Stop recording'
        : draft
          ? 'Discard recording'
          : 'Record voice';
      recordBtn.disabled = requesting || Boolean(recorder && !recording);
      submit.disabled = Boolean(recorder || requesting);
      submit.textContent = draft && !input.value.trim() ? 'Save voice memo' : 'Ask';
    }
    function voice() {
      return window.speechSynthesis
        ?.getVoices()
        .find((v) => v.localService === true && /^en\b/i.test(v.lang));
    }
    function showHistory() {
      const rows = recent(),
        visible = compact ? rows.slice(0, 1) : rows;
      history.innerHTML =
        '<div class="cv-history-head"><h3>' +
        (compact ? 'Latest submission' : 'Previous submissions') +
        '</h3>' +
        (compact ? '<a href="#voice">Voice history ↗</a>' : '') +
        '</div>' +
        visible
          .map((t) => {
            const own = t.mode !== 'scripted',
              clip = clips.get(t.id),
              stamp = t.date.slice(0, 10);
            const mode = {
              scripted: 'Sample voice-note transcript',
              typed: 'Typed by you',
              transcribed: 'Recorded · reviewed transcript',
              audio: 'Recorded · no transcript',
            }[t.mode];
            const links = t.links
              .filter((id) => archive.has(id))
              .map(
                (id) =>
                  '<a href="#record/' +
                  encodeURIComponent(id) +
                  '">' +
                  esc(archive.get(id).title) +
                  '</a>',
              )
              .join('');
            return (
              '<article class="cv-turn" data-id="' +
              esc(t.id) +
              '"><p class="cv-meta">' +
              esc(stamp) +
              ' · ' +
              mode +
              '</p><h4>' +
              esc(t.question || 'Voice memo') +
              '</h4>' +
              (clip
                ? '<audio controls preload="none" src="' +
                  esc(clip.url) +
                  '" aria-label="Your recording"></audio>'
                : own && t.mode !== 'typed'
                  ? '<p class="cv-meta">Audio is no longer in memory.</p>'
                  : '') +
              '<p class="cv-answer">' +
              esc(t.answer) +
              '</p>' +
              (links ? '<div class="cv-cites">' + links + '</div>' : '') +
              '<div class="cv-row">' +
              (voice() && t.mode !== 'audio'
                ? '<button type="button" data-action="read">Read reply aloud</button>'
                : '') +
              (own
                ? '<button type="button" data-action="remove">Remove submission</button>'
                : '') +
              '</div></article>'
            );
          })
          .join('');
    }
    async function localTranscription(current) {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition;
      try {
        if (!R || typeof R.available !== 'function' || !('processLocally' in R.prototype))
          return;
        if (
          (await R.available({ langs: ['en-US'], processLocally: true })) !== 'available' ||
          !active ||
          current.state !== 'recording'
        )
          return;
        const recog = new R();
        recog.lang = 'en-US';
        recog.processLocally = true;
        if (recog.processLocally !== true) return;
        const originalText = input.value.trim();
        let lastRecognizedText = input.value;
        recog.interimResults = true;
        recog.continuous = true;
        recog.onresult = (e) => {
          if (!active || recorder !== current || input.value !== lastRecognizedText) return;
          const words = Array.from(e.results, (result) => result[0].transcript);
          lastRecognizedText = [originalText, ...words].join(' ').trim().slice(0, maxChars);
          input.value = lastRecognizedText;
        };
        recog.onerror = () => {
          if (active && current.state === 'recording')
            setStatus('Recording. You can type the transcript after stopping.');
        };
        recognizer = recog;
        recog.start();
      } catch {
        haltSpeech();
      }
    }
    function stopCapture() {
      if (timeLimit !== null) clearTimeout(timeLimit);
      timeLimit = null;
      haltSpeech();
      if (recorder?.state === 'recording') {
        try {
          recorder.stop();
          if (active) controls();
        } catch {
          stopTracks();
        }
      } else stopTracks();
    }
    async function begin() {
      if (requesting || (recorder && recorder.state !== 'recording')) return;
      if (draft) {
        dropDraft();
        controls();
        setStatus('Recording discarded.');
        return;
      }
      if (recorder?.state === 'recording') {
        stopCapture();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder !== 'function') {
        setStatus('Recording is unavailable in this browser. Type your question here.');
        input.focus();
        return;
      }
      requesting = true;
      controls();
      setStatus('Waiting for microphone permission.');
      try {
        const next = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        if (!active) {
          next.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = next;
        const current = new MediaRecorder(stream);
        recorder = current;
        const chunks = [];
        let bytes = 0,
          tooLarge = false;
        current.ondataavailable = (e) => {
          if (!active || !e.data.size) return;
          bytes += e.data.size;
          if (bytes <= maxClip) chunks.push(e.data);
          else {
            tooLarge = true;
            stopCapture();
          }
        };
        current.onerror = () => {
          tooLarge = true;
          stopCapture();
          if (active) setStatus('Recording could not finish. You can still type a question.');
        };
        current.onstop = () => {
          if (timeLimit !== null) clearTimeout(timeLimit);
          timeLimit = null;
          haltSpeech();
          stopTracks();
          recorder = null;
          if (!active) return;
          if (!tooLarge && chunks.length) {
            draft = new Blob(chunks, { type: current.mimeType || chunks[0].type });
            draftURL = URL.createObjectURL(draft);
            const audio = document.createElement('audio');
            audio.controls = true;
            audio.src = draftURL;
            audio.setAttribute('aria-label', 'Review your recording');
            capture.replaceChildren(audio);
            setStatus(
              'Review the recording. Add or edit a transcript to ask a question, or save the audio by itself.',
            );
          } else
            setStatus(
              'No usable clip was saved. Try a shorter recording or type the question.',
            );
          controls();
        };
        current.start(500);
        timeLimit = setTimeout(stopCapture, 45000);
        setStatus('Recording locally, up to 45 seconds.');
        void localTranscription(current);
      } catch (e) {
        stopTracks();
        haltSpeech();
        recorder = null;
        if (active)
          setStatus(
            e.name === 'NotAllowedError'
              ? 'Microphone access was declined. You can type your question.'
              : 'Microphone unavailable. You can type your question.',
          );
      } finally {
        requesting = false;
        if (active) controls();
      }
    }
    function post(e) {
      e.preventDefault();
      if (requesting || recorder) return;
      const question = input.value.trim().slice(0, maxChars);
      if (!question && !draft) {
        setStatus('Type a question or record a voice memo.');
        input.focus();
        return;
      }
      const turn = {
        id: 'voice-' + crypto.randomUUID(),
        date: new Date().toISOString(),
        question,
        mode: draft ? (question ? 'transcribed' : 'audio') : 'typed',
        ...(question
          ? answer(question, records)
          : { answer: 'Saved locally as audio. No transcript was supplied.', links: [] }),
      };
      if (draft) {
        while (clips.size >= maxAudio) forgetClip(clips.keys().next().value);
        clips.set(turn.id, { url: draftURL });
        draftURL = '';
        draft = null;
      }
      turns.unshift(turn);
      while (turns.length > maxTurns) forgetClip(turns.pop().id);
      capture.replaceChildren();
      input.value = '';
      controls();
      setStatus(
        turn.mode === 'typed'
          ? 'Question saved in this tab.'
          : 'Saved. The four most recent clips stay in memory until reload.',
      );
      showHistory();
      notify();
    }
    function onClick(e) {
      const b = e.target.closest('button[data-action]');
      if (!b) return;
      if (b.dataset.action === 'record') {
        void begin();
        return;
      }
      const id = b.closest('[data-id]')?.dataset.id,
        turn = recent().find((t) => t.id === id);
      if (!turn) return;
      if (b.dataset.action === 'remove' && turn.mode !== 'scripted') {
        turns = turns.filter((t) => t.id !== id);
        forgetClip(id);
        showHistory();
        setStatus('Submission removed.');
        notify();
      } else if (b.dataset.action === 'read') {
        const local = voice();
        if (!local) return;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(turn.answer);
        utter.voice = local;
        ownedSpeech = utter;
        window.speechSynthesis.speak(utter);
      }
    }
    form.addEventListener('submit', post);
    input.addEventListener('input', controls);
    pane.addEventListener('click', onClick);
    window.speechSynthesis?.addEventListener('voiceschanged', showHistory);
    showHistory();
    controls();
    return () => {
      active = false;
      stopCapture();
      stopTracks();
      dropDraft();
      if (ownedSpeech) window.speechSynthesis?.cancel();
      form.removeEventListener('submit', post);
      input.removeEventListener('input', controls);
      pane.removeEventListener('click', onClick);
      window.speechSynthesis?.removeEventListener('voiceschanged', showHistory);
    };
  }
  window.CreatureVoice = { mount, recent, receipts };
})();
