/* The daily desk and the judgment room read the same queue. */
window.CreatureToday = (() => {
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function link(label, href, className) {
    const anchor = element('a', className, label);
    anchor.href = href;
    return anchor;
  }

  function mount(root, records) {
    const ranked = window.CreatureDecisions.ranked();
    const first = ranked[0];
    const inbox = element('section', 'daily-brief');
    inbox.append(
      element('p', 'daily-stamp', 'Thursday, 8 October · Sam at Alderfold'),
      element('h2', '', first?.title || 'A clear morning'),
      element('p', 'daily-reason', first?.reason || 'You’ve reviewed everything on the desk.'),
    );
    if (first) {
      for (const id of first.links.slice(0, 2)) {
        const source = records.find(record => record.id === id);
        if (source) inbox.append(link(source.title, '#record/' + id, 'daily-source'));
      }
    }
    inbox.append(link(first ? 'Review this decision ↗' : 'Past decisions ↗', '#judgment', 'daily-open'));

    const voice = element('section', 'daily-voice');
    voice.setAttribute('aria-label', 'Talk to CREATURE');
    const left = element('div', 'daily-left');
    left.append(inbox, voice);

    const aside = element('aside', 'daily-side');
    if (ranked.some(item => item.id === 'pilot-install' && item.status === 'open')) {
      const opportunity = element('section', 'daily-opportunity');
      opportunity.append(
        element('small', '', 'An opening'),
        element('h3', '', 'Dev has the bench on Thursday.'),
        element('p', '', 'Dev can test the warm restart before the lobby install.'),
        link('Read Dev’s offer ↗', '#record/pilot-dry-run'),
      );
      aside.append(opportunity);
    }

    const booking = element('section', 'daily-booking');
    booking.append(
      element('small', '', 'Coming up'),
      element('h3', '', 'Friday train · 3:18 pm'),
      link('Amtrak · DEMO-AMT-7Q4', '#reference/DEMO-AMT-7Q4'),
      link('What changed on the ticket', '#record/rail-amended'),
    );
    const profile = element('section', 'daily-profile');
    aside.append(booking);
    const soloTrip = records.find(record => record.id === 'quiet-alone');
    if (soloTrip) {
      const excerpt = soloTrip.body.match(/^[^.!?]+[.!?]?/)[0];
      profile.append(
        element('small', '', 'From Sam’s notebook'),
        element('blockquote', '', '“' + excerpt + '”'),
        link('Read the original note', '#record/' + soloTrip.id),
        link('Where it shows up in my profile ↗', '#portrait'),
      );
      aside.append(profile);
    }

    const columns = element('div', 'daily-grid');
    columns.append(left, aside);
    const foot = element('nav', 'daily-room-links');
    foot.setAttribute('aria-label', 'Explore the cockpit');
    const rooms = [
      ['Recent conversations', 'voice'], ['Connected apps', 'apps'],
      ['The Den', 'den'], ['Spring 2027', 'tomorrow'],
    ];
    for (const [name, id] of rooms) foot.append(link(name, '#' + id));
    const desk = element('div', 'daily');
    desk.append(columns, foot);
    root.replaceChildren(desk);
    return window.CreatureVoice.mount(voice, records, { compact: true });
  }
  return { mount };
})();
