// Minimal fake of the Gemini generateContent endpoint for local/CI testing.
// Usage: node test/fake-gemini.mjs [port]   (then set GEMINI_API_BASE_URL=http://localhost:4010/v1beta)
// Control failure modes at runtime: POST /__mode  {"mode":"ok|slow|bad_json_once|http500_once|always_500"}
import http from 'node:http';

const port = Number(process.argv[2] ?? 4010);
let mode = 'ok';
let hits = 0;

const canned = {
  analysis: { grammarScore: 88, readabilityScore: '82', professionalismScore: 90.4, strengths: ['Clear formatting', 'Quantified impact'], weaknesses: ['Generic summary', 'Weak verbs'], weakBulletPoints: [{ original: 'Helped with backend development tasks', issue: 'Vague scope, no impact' }], repeatedWords: [{ word: 'developed', count: 3 }], formattingSuggestions: ['Use one bullet style'] },
  ats: { atsScore: 78, reasoning: 'Standard headings, parseable layout; missing some keywords.', strongKeywords: ['Python', 'PostgreSQL'], missingKeywords: ['CI/CD', 'AWS'], sectionsDetected: ['Summary', 'Experience', 'Education', 'Skills'], sectionsMissing: ['Certifications'], keywordDensity: { Python: 3, API: 3 }, suggestions: ['Add certifications'] },
  comparison: { overallMatchScore: 71, matchingSkills: ['Python', 'REST APIs', 'PostgreSQL'], missingSkills: ['AWS', 'CI/CD'], missingKeywords: ['cloud'], suggestedKeywords: ['GitHub Actions'], recommendedCertifications: ['AWS Cloud Practitioner'], recommendedProjects: ['Containerize a project'], relevantTechnologies: ['Docker'], educationMatch: 90, experienceMatch: 65, softSkillsMatch: 80, technicalSkillsMatch: 68, categoryDetails: { education: { resume: 'BSc Computer Engineering', jd: "Bachelor's in CS" }, experience: { resume: '1 internship', jd: '0-2 years' }, softSkills: { resume: 'Teamwork', jd: 'Collaboration' } } },
  career: { missingSkills: ['Kubernetes'], recommendedCourses: ['Docker Mastery'], recommendedCertifications: ['AWS CCP'], technologiesToLearn: ['Terraform'], suggestedCareerPath: 'Backend engineer, then platform engineer, then tech lead.' },
};

function respond(prompt) {
  if (prompt.includes("Review the resume's writing quality")) return canned.analysis;
  if (prompt.includes('Assess how well Applicant Tracking')) return canned.ats;
  if (prompt.includes('Compare the resume against the job description')) return canned.comparison;
  if (prompt.includes('advise the candidate on career growth')) return canned.career;
  if (prompt.includes('Rewrite each resume snippet')) {
    const items = [...prompt.matchAll(/<item index="\d+">\n([\s\S]*?)\n<\/item>/g)].map((m) => m[1]);
    return { rewrites: items.map((o) => ({ original: o, rewritten: `Led ${o.toLowerCase()} improving results by [X%]` })) };
  }
  if (prompt.includes('Generate 10 realistic interview questions')) {
    const pin = (prompt.match(/category "(\w+)"/) ?? [])[1];
    return { questions: Array.from({ length: 4 }, (_, i) => ({ category: pin ?? ['behavioral', 'technical', 'hr', 'technical'][i], difficulty: ['easy', 'medium', 'hard', 'medium'][i], question: `Tell me about your project number ${i + 1} in detail?`, suggestedAnswerNotes: 'Cover scope, your role, and measurable outcome.' })) };
  }
  if (prompt.includes('Write a cover letter')) return { coverLetter: 'Dear Hiring Manager,\n\n' + 'I am excited to apply for this role. '.repeat(8) + '\n\nSincerely,\nJane Doe' };
  return { error: 'unrecognised prompt' };
}

http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (req.url === '/__mode') { mode = JSON.parse(body).mode; res.end('{}'); return; }
    if (req.url === '/__hits') { res.end(String(hits)); return; }
    if (!req.headers['x-goog-api-key']) { res.statusCode = 403; res.end('{}'); return; }
    hits++;
    const send = (status, obj) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(obj)); };
    if (mode === 'always_500') return send(500, { error: 'boom' });
    if (mode === 'http500_once') { mode = 'ok'; return send(500, { error: 'boom' }); }
    const prompt = JSON.parse(body).contents[0].parts[0].text;
    let text = JSON.stringify(respond(prompt));
    if (mode === 'bad_json_once') { mode = 'ok'; text = 'Sure! Here is the analysis: {not json'; }
    else if (hits % 3 === 0) text = '```json\n' + text + '\n```'; // exercise fence stripping
    const reply = () => send(200, { candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] });
    if (mode === 'slow') setTimeout(reply, 4000); else reply();
  });
}).listen(port, () => console.log(`fake gemini on :${port}`));
