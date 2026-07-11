import { useMemo, useState } from 'react';
import { parseJobDescriptionFile, parseResumeFile } from './utils/parser';

const defaultRoles = [
  { title: 'Product Analyst', keywords: ['analytics', 'product', 'data', 'insights'], base: 78 },
  { title: 'Technical Program Manager', keywords: ['project', 'stakeholder', 'planning', 'delivery'], base: 65 },
  { title: 'Business Analyst', keywords: ['requirements', 'process', 'modeling', 'stakeholder'], base: 62 },
  { title: 'Data Analyst', keywords: ['excel', 'sql', 'data', 'visualization'], base: 58 },
];

function normalizeText(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitKeywords(text: string) {
  return Array.from(
    new Set(
      normalizeText(text)
        .split(' ')
        .filter((word) => word.length > 3),
    ),
  );
}

function scoreMatch(resumeWords: string[], jobWords: string[]) {
  const resumeSet = new Set(resumeWords);
  const matched = jobWords.filter((word) => resumeSet.has(word));
  const uniqueJobCount = Math.max(1, jobWords.length);
  return {
    matched: Array.from(new Set(matched)),
    missing: jobWords.filter((word) => !resumeSet.has(word)),
    score: Math.min(100, Math.round((matched.length / uniqueJobCount) * 100)),
  };
}

function suggestRoles(resumeWords: string[]) {
  return defaultRoles.map((role) => {
    const matchCount = role.keywords.filter((keyword) => resumeWords.includes(keyword)).length;
    const percent = Math.min(100, role.base + matchCount * 6);
    return { title: role.title, match: percent };
  });
}

function getSuggestions(missing: string[]) {
  if (!missing.length) {
    return ['Your resume already includes the main job keywords. Focus on tailoring bullet points for each role.'];
  }

  return [
    `Add ${missing.slice(0, 5).join(', ')} to your work experience or skills section.`,
    'Use action-driven metrics and results for each achievement.',
    'Match the job description language for role titles and tools where relevant.',
  ];
}

function JobRoleCard({ title, match }: { title: string; match: number }) {
  return (
    <div className="card role-card">
      <div className="role-card__header">
        <h3>{title}</h3>
        <span>{match}%</span>
      </div>
      <div className="progress-bar small">
        <div style={{ width: `${match}%` }} />
      </div>
    </div>
  );
}

export default function App() {
  const [resumeText, setResumeText] = useState('');
  const [jobText, setJobText] = useState('');
  const [analysis, setAnalysis] = useState<{
    score: number;
    matched: string[];
    missing: string[];
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    roles: { title: string; match: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const resumeWords = useMemo(() => splitKeywords(resumeText), [resumeText]);
  const jobWords = useMemo(() => splitKeywords(jobText), [jobText]);

  async function handleResumeUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const text = await parseResumeFile(file);
      setResumeText(text);
      setAnalysis(null);
    } catch (error) {
      window.alert((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze() {
    if (!resumeText || !jobText) {
      window.alert('Please upload a resume and paste the job description.');
      return;
    }

    setLoading(true);
    try {
      const { score, matched, missing } = scoreMatch(resumeWords, jobWords);
      const strengths = matched.length
        ? [`Strong alignment on ${matched.slice(0, 4).join(', ')}.`]
        : ['Resume has room to better align with the job description keywords.'];
      const weaknesses = missing.length
        ? [`Missing ${missing.slice(0, 4).join(', ')} from the job description.`]
        : ['Resume already covers most job keywords.'];
      const suggestions = getSuggestions(missing);
      const roles = suggestRoles(resumeWords);

      setAnalysis({ score, matched, missing, strengths, weaknesses, suggestions, roles });
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setResumeText('');
    setJobText('');
    setAnalysis(null);
    setLoading(false);
  }

  function downloadReport() {
    window.print();
  }

  return (
    <div className={`app-shell ${theme}`}>
      <header className="topbar">
        <div>
          <p className="eyebrow">AI Resume Analyzer</p>
          <h1>Resume vs Job Description Dashboard</h1>
        </div>
        <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} className="theme-toggle">
          {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
        </button>
      </header>

      <main className="layout-grid">
        <section className="panel">
          <div className="panel__header">
            <h2>Upload & Analyze</h2>
            <span>Submit resume and JD to generate an ATS-friendly score.</span>
          </div>

          <div className="form-grid">
            <label className="file-card">
              <span>Resume Upload</span>
              <input type="file" accept="application/pdf,.docx" onChange={handleResumeUpload} />
            </label>

            <label className="textarea-card">
              <span>Job Description</span>
              <textarea
                value={jobText}
                onChange={(event) => {
                  setJobText(event.target.value);
                  setAnalysis(null);
                }}
                placeholder="Paste the full job description here"
              />
            </label>
          </div>

          <div className="actions-row">
            <button onClick={handleAnalyze} disabled={loading}>
              {loading ? 'Analyzing...' : 'Analyze Resume'}
            </button>
            <button onClick={downloadReport} className="secondary" disabled={loading}>
              Download Report
            </button>
            <button onClick={handleReset} className="secondary" disabled={loading}>
              Clear
            </button>
          </div>
        </section>

        <section className="panel summary-panel">
          <div className="panel__header">
            <h2>ATS Snapshot</h2>
            <span>Instant review of resume relevance and strengths.</span>
          </div>

          {analysis ? (
            <>
              <div className="score-card">
                <div>
                  <p>ATS Match Score</p>
                  <strong>{analysis.score}%</strong>
                </div>
                <div className="progress-bar large">
                  <div style={{ width: `${analysis.score}%` }} />
                </div>
              </div>

              <div className="breakdown-grid">
                <div className="metric-card">
                  <p>Matched Skills</p>
                  <strong>{analysis.matched.length}</strong>
                </div>
                <div className="metric-card">
                  <p>Missing Keywords</p>
                  <strong>{analysis.missing.length}</strong>
                </div>
                <div className="metric-card">
                  <p>Suggested Roles</p>
                  <strong>{analysis.roles.length}</strong>
                </div>
              </div>

              <div className="card-section">
                <h3>Matched Skills</h3>
                <div className="tag-list">
                  {analysis.matched.slice(0, 12).map((skill) => (
                    <span key={skill} className="tag matched">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="card-section">
                <h3>Missing Keywords</h3>
                <div className="tag-list">
                  {analysis.missing.slice(0, 12).map((skill) => (
                    <span key={skill} className="tag missing">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <p>Upload a resume and paste a job description to see your match score.</p>
            </div>
          )}
        </section>

        {analysis && (
          <section className="panel insights-panel">
            <div className="panel__header">
              <h2>Insights & Recommendations</h2>
              <span>Actionable feedback for a better ATS match.</span>
            </div>

            <div className="insights-grid">
              <div className="insight-card">
                <h3>Strengths</h3>
                <ul>
                  {analysis.strengths.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="insight-card">
                <h3>Weaknesses</h3>
                <ul>
                  {analysis.weaknesses.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="insight-card">
                <h3>Suggestions</h3>
                <ul>
                  {analysis.suggestions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="card-section roles-section">
              <h3>Recommended Roles</h3>
              <div className="role-grid">
                {analysis.roles.map((role) => (
                  <JobRoleCard key={role.title} title={role.title} match={role.match} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
