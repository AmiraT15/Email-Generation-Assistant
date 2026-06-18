/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, FormEvent, useEffect } from 'react';
import { Mail, Eye, EyeOff, Info, Check, Calendar, FileText, Clock, TrendingUp, Key, List, Users, Star, Zap, Send, History, Copy, BarChart2, ChevronDown, ChevronUp } from 'lucide-react';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from './firebase';

const quickFills = [
  { label: 'Follow-up', icon: Calendar, intent: 'Follow up on yesterday\'s initial product demo meeting.', facts: '• Demoed the new platform features\n• Answered questions about security\n• Action item: Send pricing proposal by Friday', tone: 'Formal' },
  { label: 'Outreach', icon: TrendingUp, intent: 'Cold outreach to a potential seed investor in the climate tech space.', facts: '• Our startup just reached $100k ARR\n• Launching our Series A raise next month\n• Seeking lead investor with B2B SaaS experience', tone: 'Assertive' },
  { label: 'Delay Apology', icon: Clock, intent: 'Apologize to a customer for a shipment delay due to supply chain issues.', facts: '• Order #12345 delayed by 5 days\n• Cause: unexpected customs delay\n• Offered a 20% discount on the next order', tone: 'Empathetic' },
  { label: 'Cold Sales', icon: Zap, intent: 'Reach out to a marketing director about our new SEO tool.', facts: '• Noticed they are scaling their content team\n• Our tool reduces keyword research time by 50%\n• Offer a quick 10-minute discovery call', tone: 'Casual' },
  { label: 'Proposal Req', icon: FileText, intent: 'Request a detailed project proposal and pricing from a vendor.', facts: '• Need a brand redesign for our website\n• Timeline: 3 months to completion\n• Budget range: $10k - $15k', tone: 'Formal' },
  { label: 'Feedback', icon: Users, intent: 'Provide constructive feedback to a team member on their recent presentation.', facts: '• Great energy and product knowledge\n• Could improve on pacing and audience engagement\n• Happy to do a dry run together next time', tone: 'Empathetic' },
  { label: 'Partnership', icon: Star, intent: 'Propose a co-marketing partnership with a non-competing brand.', facts: '• Shared target audience in the fitness space\n• Idea: host a joint webinar next month\n• Both sides promote to their email lists', tone: 'Friendly' },
  { label: 'Renewal', icon: Check, intent: 'Remind a client that their annual contract expires in 3 days.', facts: '• Current plan ends on Friday\n• Cannot guarantee continued service without renewal\n• Click the link to securely update payment info', tone: 'Urgent' },
  { label: 'Welcome', icon: Mail, intent: 'Welcome a new user who just signed up for our app.', facts: '• Thrilled to have them on board\n• Step 1: Complete your user profile\n• Reply here if you get stuck with anything', tone: 'Casual' },
  { label: 'Escalation', icon: Info, intent: 'Escalate a critical server outage to the engineering leadership team.', facts: '• Main production database went down at 10:15 AM\n• All customer logins are currently failing\n• Requires immediate senior engineer intervention', tone: 'Urgent' }
];

export default function App() {
  const [intent, setIntent] = useState('');
  const [keyFacts, setKeyFacts] = useState('');
  const [isGeneratingFacts, setIsGeneratingFacts] = useState(false);
  
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');

  const [tone, setTone] = useState('Professional');
  const [length, setLength] = useState('Medium');
  const [strategy, setStrategy] = useState('All three (recommended)');

  const [generatedEmail, setGeneratedEmail] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  
  const [history, setHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [userId, setUserId] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);
  
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<any>(null);
  const [showRules, setShowRules] = useState(false);

  const handleCopy = () => {
    if (generatedEmail) {
      navigator.clipboard.writeText(generatedEmail);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  useEffect(() => {
    let storedUserId = localStorage.getItem('applet_user_id');
    if (!storedUserId) {
      storedUserId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
      localStorage.setItem('applet_user_id', storedUserId);
    }
    setUserId(storedUserId);
  }, []);

  useEffect(() => {
    if (userId) {
      loadHistory();
    }
  }, [userId]);

  const loadHistory = async () => {
    if (!userId) return;
    try {
      const q = query(
        collection(db, 'generated_emails'),
        where('userId', '==', userId)
      );
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      docs.sort((a: any, b: any) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      setHistory(docs);
    } catch (e) {
      console.error("Error loading history", e);
    }
  };

  const tones = ['Formal', 'Assertive', 'Empathetic', 'Casual', 'Friendly', 'Urgent'];
  const lengths = ['Short', 'Medium', 'Long'];
  const strategies = [
    'All three (recommended)',
    'Role-playing only',
    'Few-shot only',
    'Chain-of-thought only'
  ];

  const handleGenerateFacts = async (intentToUse?: any) => {
    const targetIntent = typeof intentToUse === 'string' ? intentToUse : intent;
    console.log('[handleGenerateFacts] called. targetIntent:', targetIntent);
    if (!targetIntent) return;
    setIsGeneratingFacts(true);
    try {
      console.log('[handleGenerateFacts] fetching /api/generate-facts with intent:', targetIntent);
      const response = await fetch('/api/generate-facts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: targetIntent })
      });
      const data = await response.json();
      console.log('[handleGenerateFacts] received response json:', data);
      if (response.ok && data.text) {
        setKeyFacts(data.text);
      } else if (!response.ok) {
        console.error('[handleGenerateFacts] backend error:', data);
      }
    } catch (err) {
      console.error('[handleGenerateFacts] Error fetching facts:', err);
    } finally {
      setIsGeneratingFacts(false);
    }
  };

  const handleEvaluate = async () => {
    if (!generatedEmail) return;
    setIsEvaluating(true);
    setEvaluationResult(null);
    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailText: generatedEmail,
          intent,
          keyFacts,
          tone
        })
      });
      const data = await response.json();
      if (response.ok) {
        setEvaluationResult(data);
      } else {
        console.error('Eval error:', data.error);
      }
    } catch (e) {
      console.error('Eval error:', e);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError('');
    
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          intent,
          keyFacts,
          senderName,
          recipientName,
          senderEmail,
          recipientEmail,
          tone,
          length,
          strategy
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate email');
      }

      setGeneratedEmail(data.text);
      setEvaluationResult(null);
      
      if (userId) {
        await addDoc(collection(db, 'generated_emails'), {
          intent,
          keyFacts: keyFacts || '',
          recipientEmail: recipientEmail || '',
          generatedText: data.text,
          userId: userId,
          createdAt: serverTimestamp()
        });
        loadHistory();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-stone-800 font-sans p-6 md:p-12 lg:p-16">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex items-center gap-6 mb-10 border-b border-stone-200 pb-10">
          <div className="p-4 bg-[#f5f2eb] rounded-2xl shrink-0">
            <Mail className="w-8 h-8 text-stone-800" />
          </div>
          <div>
            <h1 className="text-3xl md:text-[2.5rem] font-serif font-bold tracking-tight text-stone-900 mb-2">
              Email Generation Assistant
            </h1>
            <p className="text-stone-500 text-base md:text-lg">
              Craft professional emails with advanced prompt engineering strategies
            </p>
          </div>
        </header>

        {/* Quick Fill Scenarios */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4 text-sm font-bold tracking-widest uppercase text-stone-700">
            <Zap className="w-5 h-5 text-yellow-500" />
            Quick Scenarios
          </div>
          <div className="flex flex-wrap gap-2">
            {quickFills.map((fill, idx) => {
              const Icon = fill.icon;
              return (
                <button 
                  key={idx}
                  onClick={() => { 
                    setIntent(fill.intent); 
                    setKeyFacts(fill.facts); 
                    setTone(fill.tone); 
                  }} 
                  className="bg-white border border-stone-200 text-stone-600 rounded-lg px-3 py-2 text-[0.85rem] flex items-center gap-2 hover:bg-stone-50 transition-colors shadow-sm"
                >
                  <Icon className="w-4 h-4 text-stone-400" />
                  {fill.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Two Column Layout for Intent and Facts */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Email Intent Card */}
          <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
            <div className="flex items-center gap-2 mb-6 text-sm font-bold tracking-widest uppercase text-stone-700">
              <Info className="w-4 h-4" />
              Email Intent
            </div>
            
            <div className="relative">
              <textarea 
                className="w-full h-32 md:h-40 resize-none bg-white border border-stone-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-stone-400 pb-8"
                style={{ borderLeftWidth: '4px' }}
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
              />
              <div className="absolute bottom-3 right-4 text-xs font-mono text-stone-400">
                {intent.length} chars
              </div>
            </div>
          </section>

          {/* Key Facts Card */}
          <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-sm font-bold tracking-widest uppercase text-stone-700">
                <List className="w-5 h-5" />
                Key Facts To Include
              </div>
              <button
                onClick={handleGenerateFacts}
                disabled={!intent || isGeneratingFacts}
                className="text-stone-500 hover:text-stone-800 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {isGeneratingFacts ? 'Generating...' : 'Auto-fill'}
              </button>
            </div>
            
            <div className="relative">
              <textarea 
                className="w-full h-32 md:h-40 resize-none bg-white border border-stone-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-stone-400 pb-8"
                style={{ borderLeftWidth: '4px' }}
                value={keyFacts}
                onChange={(e) => setKeyFacts(e.target.value)}
              />
              <div className="absolute bottom-3 right-4 text-xs font-mono text-stone-400">
                {keyFacts.length} chars
              </div>
            </div>
          </section>
        </div>

        {/* Sender & Recipient Card */}
        <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
          <div className="flex items-center gap-2 mb-8 text-sm font-bold tracking-widest uppercase text-stone-700">
            <Users className="w-5 h-5" />
            Sender & Recipient
          </div>
          
          <div className="grid md:grid-cols-2 gap-x-8 gap-y-6">
            <div>
              <label className="block text-stone-600 text-sm mb-2">Your Name</label>
              <input 
                type="text" 
                placeholder="e.g., John Smith"
                className="w-full bg-[#faf9f6] border border-stone-200 rounded-xl px-4 py-3 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-400"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-stone-600 text-sm mb-2">Recipient Name</label>
              <input 
                type="text" 
                placeholder="e.g., Sarah Johnson"
                className="w-full bg-[#faf9f6] border border-stone-200 rounded-xl px-4 py-3 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-400"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-stone-600 text-sm mb-2">Your Email</label>
              <input 
                type="email" 
                placeholder="e.g., john@company.com"
                className="w-full bg-[#faf9f6] border border-stone-200 rounded-xl px-4 py-3 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-400"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-stone-600 text-sm mb-2">Recipient Email</label>
              <input 
                type="email" 
                placeholder="e.g., sarah@client.com"
                className="w-full bg-[#faf9f6] border border-stone-200 rounded-xl px-4 py-3 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-400"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Tone & Length Card */}
        <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
          <div className="flex items-center gap-2 mb-8 text-sm font-bold tracking-widest uppercase text-stone-700">
            <Star className="w-5 h-5" />
            Tone & Length
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-stone-600 text-sm mb-4">Tone</label>
              <div className="flex flex-wrap gap-3">
                {tones.map(t => (
                  <button 
                    key={t}
                    onClick={() => setTone(t)}
                    className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${tone === t ? 'bg-[#1c1917] text-white border border-[#1c1917]' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-stone-600 text-sm mb-4">Length</label>
              <div className="flex flex-wrap gap-3">
                {lengths.map(l => (
                  <button 
                    key={l}
                    onClick={() => setLength(l)}
                    className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${length === l ? 'bg-[#1c1917] text-white border border-[#1c1917]' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Prompt Engineering Strategy */}
        <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
          <div className="flex items-center gap-2 mb-6 text-sm font-bold tracking-widest uppercase text-stone-700">
            <Info className="w-4 h-4" />
            Prompt Engineering Strategy
          </div>
          
          <div className="flex flex-wrap gap-3 mb-6">
            {strategies.map(s => (
              <button 
                key={s}
                onClick={() => setStrategy(s)}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${strategy === s ? 'bg-[#1c1917] text-white border border-[#1c1917]' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}`}
              >
                {s}
              </button>
            ))}
          </div>
          
          <div className="bg-[#f5f2eb] rounded-xl p-6 text-stone-800 text-[15px] leading-relaxed min-h-[96px] flex items-center">
            {strategy === 'All three (recommended)' && (
              <p><span className="font-semibold italic">Combined (Role + Few-Shot + CoT):</span> The model is assigned the persona of a senior communication strategist, shown two reference email pairs, then instructed to reason step-by-step through audience, structure, and tone before drafting — producing the highest-quality, most reliable output.</p>
            )}
            {strategy === 'Role-playing only' && (
              <p><span className="font-semibold italic">Role-playing:</span> The model is assigned the persona of a senior communication strategist and expert email copywriter, helping it adopt a more professional and authoritative tone.</p>
            )}
            {strategy === 'Few-shot only' && (
              <p><span className="font-semibold italic">Few-shot:</span> The model is provided with carefully crafted examples of high-quality emails to demonstrate the desired structure, tone, and formatting.</p>
            )}
            {strategy === 'Chain-of-thought only' && (
              <p><span className="font-semibold italic">Chain-of-thought:</span> The model is instructed to reason step-by-step through the audience, core message, and tone before generating the final draft, leading to more logical and tailored results.</p>
            )}
          </div>
        </section>

        {/* Generate Button */}
        <button 
          onClick={handleGenerate}
          disabled={isGenerating}
          className="w-full bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 rounded-xl p-4 flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50"
        >
          <Zap className="w-4 h-4" />
          {isGenerating ? 'Generating...' : 'Generate email'}
        </button>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-200">
            {error}
          </div>
        )}

        {/* Generated Email Result */}
        <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-sm font-bold tracking-widest uppercase text-stone-700">
              <Mail className="w-4 h-4" />
              Generated Email
            </div>
            {generatedEmail && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-sm font-medium transition-colors"
                >
                  {isCopied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>
                <a 
                  href={`mailto:${recipientEmail}?subject=${encodeURIComponent(intent || 'Generated Email')}&body=${encodeURIComponent(generatedEmail)}`}
                  className="flex items-center gap-2 px-4 py-2 bg-[#52845c] hover:bg-[#436b4a] text-white rounded-lg text-sm font-medium transition-colors"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Send className="w-4 h-4" />
                  Send Email
                </a>
              </div>
            )}
          </div>
          
          <div className={`rounded-xl p-6 md:p-8 min-h-[250px] whitespace-pre-wrap ${generatedEmail ? 'bg-white border border-stone-200 text-stone-800' : 'bg-[#f5f2eb] border-0 text-stone-400 italic'}`}>
            {generatedEmail ? generatedEmail : 'Your generated email will appear here. Fill in the details above and click "Generate email" to get started.'}
          </div>

          {generatedEmail && (
            <div className="mt-6 border-t border-stone-200 pt-6">
              <div className="mb-4">
                <button
                  onClick={() => setShowRules(!showRules)}
                  className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800 transition-colors"
                >
                  {showRules ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  Preview evaluation rules
                </button>
                {showRules && (
                  <div className="mt-3 p-4 bg-stone-50 rounded-xl border border-stone-200 text-sm overflow-x-auto text-left">
                    <table className="w-full min-w-[600px] text-stone-700">
                      <thead>
                        <tr className="border-b border-stone-200 text-left">
                          <th className="pb-2 font-semibold w-1/4">Metric</th>
                          <th className="pb-2 font-semibold w-2/4">What it measures</th>
                          <th className="pb-2 font-semibold w-1/4">Why it's specific to email generation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200 align-top">
                        <tr>
                          <td className="py-3 font-medium">Fact recall (1-10)</td>
                          <td className="py-3 pr-4">Did every key fact get woven in naturally, not skipped or listed mechanically?</td>
                          <td className="py-3">Generic text quality metrics ignore whether specific instructed content survived the generation</td>
                        </tr>
                        <tr>
                          <td className="py-3 font-medium">Tone accuracy (1-10)</td>
                          <td className="py-3 pr-4">Does the email's word choice, sentence rhythm, and register authentically match the requested tone?</td>
                          <td className="py-3">"Formal" and "Empathetic" are meaningfully different — this metric catches when the model blurs them</td>
                        </tr>
                        <tr>
                          <td className="py-3 font-medium">Clarity & fluency (1-10)</td>
                          <td className="py-3 pr-4">Is it grammatically clean, logically sequenced, appropriately concise, and immediately sendable?</td>
                          <td className="py-3">Email-specific — a 400-word response might score high on general fluency but fail as an email</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <button
                onClick={handleEvaluate}
                disabled={isEvaluating}
                className="flex items-center justify-center gap-2 w-full py-3 bg-[#faf9f6] hover:bg-stone-100 text-stone-700 border border-stone-200 rounded-xl font-medium transition-colors disabled:opacity-50"
              >
                <BarChart2 className="w-5 h-5" />
                {isEvaluating ? 'Evaluating...' : 'Run quality evaluation'}
              </button>

              {evaluationResult && (
                <div className="mt-6 grid md:grid-cols-3 gap-4">
                  <div className="bg-[#faf9f6] p-4 rounded-xl border border-stone-200">
                    <div className="flex justify-between items-center mb-2">
                       <h4 className="font-semibold text-stone-800 text-sm tracking-wide">Fact Recall</h4>
                       <div className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center text-sm font-bold">{evaluationResult?.factRecall?.score || '-'}</div>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed">{evaluationResult?.factRecall?.explanation}</p>
                  </div>

                  <div className="bg-[#faf9f6] p-4 rounded-xl border border-stone-200">
                    <div className="flex justify-between items-center mb-2">
                       <h4 className="font-semibold text-stone-800 text-sm tracking-wide">Tone Accuracy</h4>
                       <div className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center text-sm font-bold">{evaluationResult?.toneAccuracy?.score || '-'}</div>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed">{evaluationResult?.toneAccuracy?.explanation}</p>
                  </div>

                  <div className="bg-[#faf9f6] p-4 rounded-xl border border-stone-200">
                    <div className="flex justify-between items-center mb-2">
                       <h4 className="font-semibold text-stone-800 text-sm tracking-wide">Clarity & Fluency</h4>
                       <div className="w-8 h-8 rounded-full bg-stone-800 text-white flex items-center justify-center text-sm font-bold">{evaluationResult?.clarityFluency?.score || '-'}</div>
                    </div>
                    <p className="text-xs text-stone-500 leading-relaxed">{evaluationResult?.clarityFluency?.explanation}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
        
        {/* History Section */}
        {userId && history.length > 0 && (
          <section className="bg-white border border-stone-200 rounded-[24px] p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2 text-sm font-bold tracking-widest uppercase text-stone-700">
                <History className="w-5 h-5" />
                Email History
              </div>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="text-stone-500 hover:text-stone-800 text-xs font-semibold uppercase tracking-wider"
              >
                {showHistory ? 'Hide' : 'Show'}
              </button>
            </div>
            
            {showHistory && (
              <div className="space-y-6">
                {history.map(item => (
                  <div key={item.id} className="border border-stone-100 bg-[#faf9f6] p-6 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-semibold text-stone-800">Intent: {item.intent}</h4>
                        <p className="text-xs text-stone-500 mt-1">To: {item.recipientEmail || 'Unspecified'}</p>
                      </div>
                      {item.createdAt?.seconds && (
                        <span className="text-xs text-stone-400">
                          {new Date(item.createdAt.seconds * 1000).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="whitespace-pre-wrap text-sm text-stone-700 bg-white border border-stone-200 p-4 rounded-lg">
                      {item.generatedText}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        
        <div className="h-12"></div> {/* Bottom padding */}

      </div>
    </div>
  );
}
