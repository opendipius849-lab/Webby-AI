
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

  const [imagePrompt, setImagePrompt] = React.useState('');
  const [imageBusy, setImageBusy] = React.useState(false);
  const [generatedImage, setGeneratedImage] = React.useState('');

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
    ['Character design', '♙', 'Create characters'],
    ['AI Image Generator', '🎨', 'Generate images with AI']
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
    setTool('Animation');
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

  async function generateImage() {
    const prompt = imagePrompt.trim();

    if (!prompt || imageBusy) return;

    setImageBusy(true);
    setNotice('');
    setGeneratedImage('');

    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Image generation failed.');
      }

      if (!data.image) {
        throw new Error('The AI did not return an image.');
      }

      setGeneratedImage(data.image);
      setNotice('Your image has been generated successfully!');
    } catch (error) {
      setNotice(error.message || 'Unable to generate image.');
    } finally {
      setImageBusy(false);
    }
  }

  function downloadImage() {
    if (!generatedImage) return;

    const link = document.createElement('a');
    link.href = generatedImage;
    link.download = 'webby-ai-image.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function openChat(c) {
    setActive(c.id);
    setMsgs(c.messages);
    setNotice('');
    setPage('chat');
    setTool('Animation');
  }

  function selectTool(name) {
    setTool(name);
    setNotice('');

    if (name === 'AI Image Generator') {
      setPage('image');
    } else {
      setPage('chat');
    }
  }

  function toggleSettings() {
    setPage(current =>
      current === 'settings' ? 'chat' : 'settings'
    );
    setNotice('');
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
              Make Webby AI look and feel the way you want.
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
          <p>Choose the overall look of Webby AI.</p>

          <div className="setting-options">
            <Option label="Black" value="black"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'black')} />
            <Option label="Dark" value="dark"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'dark')} />
            <Option label="Light" value="light"
              current={settings.theme}
              onClick={() => updateSetting('theme', 'light')} />
          </div>
        </div>

        <div className="settings-section">
          <h2>Accent color</h2>
          <p>Choose the color used for buttons, highlights and details.</p>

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
            <Option label="Rounded bubbles" value="rounded"
              current={settings.bubbles}
              onClick={() => updateSetting('bubbles', 'rounded')} />
            <Option label="Square bubbles" value="square"
              current={settings.bubbles}
              onClick={() => updateSetting('bubbles', 'square')} />
          </div>
        </div>

        <div className="settings-section">
          <h2>Font size</h2>
          <p>Adjust the text size throughout the app.</p>

          <div className="setting-options">
            <Option label="Small" value="small"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'small')} />
            <Option label="Medium" value="medium"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'medium')} />
            <Option label="Large" value="large"
              current={settings.fontSize}
              onClick={() => updateSetting('fontSize', 'large')} />
          </div>
        </div>

        <div className="settings-section">
          <h2>Background style</h2>
          <p>Choose your workspace background.</p>

          <div className="setting-options">
            <Option label="Solid" value="solid"
              current={settings.background}
              onClick={() => updateSetting('background', 'solid')} />
            <Option label="Subtle gradient" value="gradient"
              current={settings.background}
              onClick={() => updateSetting('background', 'gradient')} />
          </div>
        </div>

        <div className="settings-footer">
          <span>✦ Webby AI</span>
          <small>Your preferences are saved automatically.</small>
        </div>
      </div>
    );
  }

  function ImageGeneratorPage() {
    return (
      <section style={{
        width: '100%',
        maxWidth: '850px',
        margin: '35px auto',
        padding: '20px',
        boxSizing: 'border-box'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ fontSize: '48px' }}>🎨</div>
          <h1 style={{ fontSize: '30px', margin: '12px 0' }}>
            AI <em>Image Generator</em>
          </h1>
          <p style={{ opacity: 0.7 }}>
            Turn your imagination into beautiful images.
          </p>
        </div>

        <div style={{
          padding: '22px',
          borderRadius: '18px',
          background: 'var(--panel, #171725)',
          border: '1px solid var(--border, #333)',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <label style={{
            display: 'block',
            marginBottom: '12px',
            fontWeight: 'bold'
          }}>
            Describe the image you want
          </label>

          <textarea
            value={imagePrompt}
            onChange={e => setImagePrompt(e.target.value)}
            placeholder="Example: A futuristic city at sunset, cinematic lighting, beautiful reflections, ultra detailed..."
            maxLength={1000}
            rows={5}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '15px',
              borderRadius: '12px',
              border: '1px solid var(--border, #444)',
              background: 'var(--bg, #10101a)',
              color: 'var(--text, white)',
              fontSize: '15px',
              resize: 'vertical'
            }}
          />

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            margin: '9px 0 18px',
            fontSize: '12px',
            opacity: 0.65
          }}>
            <span>Be descriptive for better results.</span>
            <span>{imagePrompt.length}/1000</span>
          </div>

          <button
            onClick={generateImage}
            disabled={imageBusy || !imagePrompt.trim()}
            style={{
              width: '100%',
              padding: '15px',
              border: 'none',
              borderRadius: '12px',
              background: 'var(--accent, #9865ff)',
              color: 'white',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: imageBusy ? 'wait' : 'pointer',
              opacity: imageBusy || !imagePrompt.trim() ? 0.6 : 1
            }}
          >
            {imageBusy ? '⏳ Creating your image...' : '✦ Generate Image'}
          </button>
        </div>

        {imageBusy && (
          <div style={{
            textAlign: 'center',
            padding: '35px',
            opacity: 0.8
          }}>
            <div style={{ fontSize: '35px' }}>✨</div>
            <p>Webby AI is bringing your imagination to life...</p>
            <p>Image generation may take a little time.</p>
          </div>
        )}

        {generatedImage && (
          <div style={{
            marginTop: '25px',
            padding: '15px',
            borderRadius: '18px',
            background: 'var(--panel, #171725)',
            border: '1px solid var(--border, #333)'
          }}>
            <h2>Your generated image</h2>

            <img
              src={generatedImage}
              alt={imagePrompt}
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
                borderRadius: '12px',
                marginTop: '15px'
              }}
            />

            <button
              onClick={downloadImage}
              style={{
                width: '100%',
                padding: '14px',
                marginTop: '15px',
                borderRadius: '10px',
                border: '1px solid var(--border, #444)',
                background: 'transparent',
                color: 'var(--text, white)',
                cursor: 'pointer',
                fontWeight: 'bold'
              }}
            >
              ↓ Download Image
            </button>
          </div>
        )}

        {notice && (
          <div className="notice" style={{ marginTop: '18px' }}>
            {notice}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className={`layout theme-${settings.theme} accent-${settings.accent} bubble-${settings.bubbles} font-${settings.fontSize} bg-${settings.background}`}>
      <aside className="side">
        <div className="brand">
          <span className="logo">✦</span>
          Webby <b>AI</b>
        </div>

        <button className="new" onClick={newChat}>
          ＋　New chat
        </button>

        <label>AI TOOLS</label>

        {tools.map(t => (
          <button
            className={'tool ' + (tool === t[0] ? 'selected' : '')}
            onClick={() => selectTool(t[0])}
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
              <b>Webby workspace</b>
              <small>AI assistant</small>
            </span>
            <span className="more">•••</span>
          </div>

          <div style={{
            textAlign: 'center',
            padding: '14px 5px 5px',
            borderTop: '1px solid var(--border, #333)',
            marginTop: '12px',
            fontSize: '11px',
            letterSpacing: '1px',
            fontWeight: 'bold',
            color: 'var(--muted, #aaa)'
          }}>
            POWERED BY <span style={{ color: 'var(--accent, #9865ff)' }}>PIUS TECH</span>
          </div>
        </div>
      </aside>

      <main>
        <header>
          <div className="mobilebrand">
            <span className="logo">✦</span>
            Webby AI
          </div>

          <span className="ready">
            <i /> AI connected
          </span>

          <button className="help" onClick={() => {
            setPage(current =>
              current === 'settings' ? 'chat' : 'settings'
            );
            setNotice('');
          }}>
            {page === 'settings' ? '← Chat' : '⚙ Settings'}
          </button>
        </header>

        {page === 'settings' ? (
          <SettingsPage />
        ) : page === 'image' ? (
          <ImageGeneratorPage />
        ) : (
          <section className="chat">
            {msgs.length ? (
              <div className="conversation">
                {msgs.map((m, i) => (
                  <div
                    className={m.role === 'user' ? 'bubble' : 'response'}
                    key={i}
                  >
                    {m.role === 'assistant' && (
                      <span className="logo">✦</span>
                    )}

                    <div>
                      {m.role === 'assistant' && <b>Webby AI</b>}
                      {m.role === 'user' && <b>You</b>}
                      <p>{m.content}</p>
                    </div>
                  </div>
                ))}

                {busy && (
                  <div className="response">
                    <span className="logo">✦</span>
                    <div>
                      <b>Webby AI</b>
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
                        selectTool(t[0]);

                        if (t[0] === 'Story ideas') {
                          setP('Give me creative animation story ideas');
                        } else if (t[0] === 'Character design') {
                          setP('Help me design a memorable animated character');
                        }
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
                placeholder="Message Webby AI…"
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
            )
                            <div className="notice">{notice}</div>
            )}
          </section>
        )}

        <footer style={{
          textAlign: 'center',
          padding: '12px',
          fontSize: '11px',
          letterSpacing: '1px',
          color: 'var(--muted, #aaa)'
        }}>
          POWERED BY <span style={{
            color: 'var(--accent, #9865ff)',
            fontWeight: 'bold'
          }}>PIUS TECH</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
            
