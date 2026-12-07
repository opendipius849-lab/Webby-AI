
import React from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const defaultSettings = {
  theme: 'black',
  accent: 'purple',
  bubbles: 'rounded',
  fontSize: 'medium',
  background: 'gradient'
};

function App() {
  const [p, setP] = React.useState('');
  const [tool, setTool] = React.useState('Animation');
  const [history, setHistory] = React.useState([]);
  const [msgs, setMsgs] = React.useState([]);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [active, setActive] = React.useState(null);
  const [page, setPage] = React.useState('chat');

  const [settings, setSettings] = React.useState(() => {
    try {
      const saved = localStorage.getItem('animate-ai-settings');
      return saved
        ? { ...defaultSettings, ...JSON.parse(saved) }
        : { ...defaultSettings };
    } catch {
      return { ...defaultSettings };
    }
  });

  React.useEffect(() => {
    try {
      localStorage.setItem(
        'animate-ai-settings',
        JSON.stringify(settings)
      );
    } catch {}
  }, [settings]);

  const tools = [
    ['Animation', '✦', 'Create animated scenes'],
    ['Image motion', '▧', 'Animate an image'],
    ['Story ideas', '✧', 'Brainstorm stories'],
    ['Character design', '♙', 'Create characters']
  ];

  function updateSetting(key, value) {
    setSettings(prev => ({ ...prev, [key]: value }));
  }

  function resetSettings() {
    setSettings({ ...defaultSettings });
    setNotice('Your appearance settings have been reset.');
  }

  function newChat() {
    setActive(null);
    setMsgs([]);
    setP('');
    setNotice('');
    setPage('chat');
  }

  async function send() {
    const text = p.trim();
    if (!text || busy) return;

    const next = [...msgs, { role: 'user', content: text }];
    setMsgs(next);
    setP('');
    setBusy(true);
    setNotice('');

    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: msgs
        })
      });

      const data = await r.json();

      if (!r.ok) {
        throw new Error(data.error || 'Request failed');
      }

      const final = [
        ...next,
        { role: 'assistant', content: data.reply }
      ];

      setMsgs(final);

      if (!active) {
        const id = Date.now();
        setActive(id);

        setHistory(prev => [
          {
            id,
            title: text.slice(0, 34),
            messages: final
          },
          ...prev
        ]);
      } else {
        setHistory(prev =>
          prev.map(c =>
            c.id === active
              ? { ...c, messages: final }
              : c
          )
        );
      }
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  function openChat(c) {
    setActive(c.id);
    setMsgs(c.messages);
    setNotice('');
    setPage('chat');
  }

  function Option({ label, value, current, onClick }) {
    return (
      <button
        className={
          'setting-option ' +
          (current === value ? 'active-option' : '')
        }
        onClick={onClick}
      >
        {label}
        {current === value && <span>✓</span>}
      </button>
    );
  }

  function SettingsPage() {
    return (
      <div className="settings-page">
        <div className="settings-heading">
          <div>
            <span className="settings-eyebrow">
              PERSONALIZATION
            </span>
            <h1>
              Customize your <em>experience</em>
            </h1>
            <p>
              Make Animate AI look and feel the way you want.
            </p>
          </div>

          <button
            className="reset-settings"
            onClick={resetSettings}
          >
            ↺ Reset
          </button>
        </div>

        <div className="settings-section">
          <h2>Appearance theme</h2>
          <p>Choose the overall look of Animate AI.</p>

          <div className="setting-options">
            <Option
              label="Black"
              value="black"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'black')}
            />
            <Option
              label="Dark"
              value="dark"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'dark')}
            />
            <Option
              label="Light"
              value="light"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'light')}
            />
          </div>
        </div>

        <div className="settings-section">
          <h2>Accent color</h2>
          <p>
            Choose the color used for buttons, highlights and details.
          </p>

          <div className="color-options">
            {[
              ['Purple', 'purple', '#9865ff'],
              ['Blue', 'blue', '#398bff'],
              ['Green', 'green', '#26bd85'],
              ['Pink', 'pink', '#ed69ad'],
              ['Orange', 'orange', '#f39b43']
            ].map(([name, value, color]) => (
              <button
                key={value}
                className={
                  'color-choice ' +
                  (settings.accent === value ? 'chosen' : '')
                }
                onClick={() => updateSetting('accent', value)}
              >
                <i style={{ background: color }} />
                {name}
                {settings.accent === value && <span>✓</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <h2>Chat appearance</h2>
          <p>Choose how your messages look.</p>

          <div className="setting-options">
            <Option
              label="Rounded bubbles"
              value="rounded"
              current={settings.bubbles}
              onClick={() => updateSetting('bubbles', 'rounded')}
            />
            <Option
              label="Square bubbles"
              value="square"
              current={settings.bubbles}
              onClick={() => updateSetting('bubbles', 'square')}
            />
          </div>
        </div>

        <div className="settings-section">
          <h2>Font size</h2>
          <p>Adjust the text size throughout the app.</p>

          <div className="setting-options">
            <Option
              label="Small"
              value="small"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'small')}
            />
            <Option
              label="Medium"
              value="medium"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'medium')}
            />
            <Option
              label="Large"
              value="large"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'large')}
            />
          </div>
        </div>

        <div className="settings-section">
          <h2>Background style</h2>
          <p>Choose your workspace background.</p>

          <div className="setting-options">
            <Option
              label="Solid"
              value="solid"
              current={settings.background}
              onClick={() => updateSetting('background', 'solid')}
            />
            <Option
              label="Subtle gradient"
              value="gradient"
              current={settings.background}
              onClick={() => updateSetting('background', 'gradient')}
            />
          </div>
        </div>

        <div className="settings-footer">
          <span>✦ Animate AI</span>
          <small>
            Your preferences are saved automatically.
          </small>
        </div>
      </div>
    );
  }

  function toggleSettings() {
    setPage(current =>
      current === 'settings' ? 'chat' : 'settings'
    );
    setNotice('');
  }

  return (
    <div
      className={`layout theme-${settings.theme} accent-${settings.accent} bubble-${settings.bubbles} font-${settings.fontSize} bg-${settings.background}`}
    >
      <aside className="side">
        <div className="brand">
          <span className="logo">✦</span>
          Animate <b>AI</b>
        </div>

        <button className="new" onClick={newChat}>
          ＋　New chat
        </button>

        <label>AI TOOLS</label>

        {tools.map(t => (
          <button
            className={
              'tool ' + (tool === t[0] ? 'selected' : '')
            }
            onClick={() => {
              setTool(t[0]);
              setPage('chat');
              setNotice('');
            }}
            key={t[0]}
          >
            <span className="ti">{t[1]}</span>
            <span>
              <b>{t[0]}</b>
              <small>{t[2]}</small>
            </span>
          </button>
        ))}

        <label className="recent">RECENT</label>

        {history.map(h => (
          <button
            className="hist"
            key={h.id}
            onClick={() => openChat(h)}
          >
            ◷　{h.title}
          </button>
        ))}

        {!history.length && (
          <small className="empty">
            Your chats will appear here
          </small>
        )}

        <div className="sidebar-bottom">
          <button
            className={
              'settings-nav ' +
              (page === 'settings' ? 'selected' : '')
            }
            onClick={toggleSettings}
          >
            ⚙　Settings
          </button>

          <div className="profile">
            <i>A</i>
            <span>
              <b>Animate workspace</b>
              <small>AI assistant</small>
            </span>
            <span className="more">•••</span>
          </div>
        </div>
      </aside>

      <main>
        <header>
          <div className="mobilebrand">
            <span className="logo">✦</span>
            Animate AI
          </div>

          <span className="ready">
            <i /> AI connected
          </span>

          <button className="help" onClick={toggleSettings}>
            {page === 'settings' ? '← Chat' : '⚙ Settings'}
          </button>
        </header>

        {page === 'settings' ? (
          <SettingsPage />
        ) : (
          <section className="chat">
            {msgs.length ? (
              <div className="conversation">
                {msgs.map((m, i) => (
                  <div
                    className={
                      m.role === 'user' ? 'bubble' : 'response'
                    }
                    key={i}
                  >
                    {m.role === 'assistant' && (
                      <span className="logo">✦</span>
                    )}

                    <div>
                      {m.role === 'assistant' && (
                        <b>Animate AI</b>
                      )}
                      {m.role === 'user' && <b>You</b>}
                      <p>{m.content}</p>
                    </div>
                  </div>
                ))}

                {busy && (
                  <div className="response">
                    <span className="logo">✦</span>
                    <div>
                      <b>Animate AI</b>
                      <p>Thinking…</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="welcome">
                <div className="biglogo">✦</div>

                <h1>
                  What will you <em>create</em> today?
                </h1>

                <p>
                  Your imagination is the only limit.
                  Let's bring your ideas to life.
                </p>

                <div className="cards">
                  {tools.map(t => (
                    <button
                      key={t[0]}
                      onClick={() => {
                        setTool(t[0]);
                        setP(
                          t[0] === 'Story ideas'
                            ? 'Give me creative animation story ideas'
                            : t[0] === 'Character design'
                            ? 'Help me design a memorable animated character'
                            : ''
                        );
                      }}
                    >
                      <span>{t[1]}</span>
                      <div>
                        <b>{t[0]}</b>
                        <small>{t[2]}</small>
                      </div>
                      <i>↗</i>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="compose">
              <div className="tooltag">
                ✦　{tool}　⌄
              </div>

              <textarea
                value={p}
                onChange={e => setP(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder="Message Animate AI…"
              />

              <div className="bottom">
                <button
                  className="add"
                  onClick={() =>
                    setNotice('Uploads are not connected yet.')
                  }
                >
                  ＋
                </button>

                <small>
                  Enter to send · Shift + Enter for new line
                </small>

                <button
                  className="send"
                  disabled={busy}
                  onClick={send}
                >
                  ↑
                </button>
              </div>
            </div>

            {notice && (
              <div className="notice">{notice}</div>
            )}

            <small className="footnote">
              Animate AI uses AI and may make mistakes.
              Do not share sensitive information.
            </small>
          </section>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
                                         
