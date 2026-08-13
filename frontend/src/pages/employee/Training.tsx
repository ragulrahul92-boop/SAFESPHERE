import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  fetchTrainingProgress,
  fetchMyTrainingAssignments,
  markLessonComplete,
  getStoredUser,
  ApiError,
  type TrainingProgressResponse,
  type TrainingAssignmentItem
} from '../../lib/api'

interface Lesson {
  title: string
  duration: string
  youtubeId: string
  description: string
  objectives: string[]
}

interface Course {
  id: number
  title: string
  icon: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  duration: string
  category: string
  lessons: Lesson[]
}

const COURSES: Course[] = [
  {
    id: 1,
    title: 'Email Security Fundamentals',
    icon: '📧',
    level: 'Beginner',
    duration: '45 min',
    category: 'Email',
    lessons: [
      {
        title: 'What is phishing?',
        duration: '6 min',
        youtubeId: 'XBkzBrXlle0',
        description: 'Learn the core mechanics of phishing attacks, common delivery vectors, and why cybercriminals target employee inboxes.',
        objectives: [
          'Understand the definition and impact of phishing',
          'Identify common email phishing vectors',
          'Recognize threat actor motivations and tactics'
        ]
      },
      {
        title: 'Identifying spoofed senders',
        duration: '5 min',
        youtubeId: 'hmTtCH6mOrk',
        description: 'Analyze display name spoofing, domain impersonation, and header manipulation used to forge sender identities.',
        objectives: [
          'Inspect sender addresses for subtle domain mismatches',
          'Differentiate display names from actual email headers',
          'Spot lookalike domains used in executive impersonation'
        ]
      },
      {
        title: 'Analyzing email headers',
        duration: '7 min',
        youtubeId: 'e3s9ExfEtPs',
        description: 'Deep dive into email authentication protocols including SPF, DKIM, and DMARC to trace true email origin points.',
        objectives: [
          'Understand SPF, DKIM, and DMARC verification results',
          'Trace Received-SPF and Authentication-Results headers',
          'Detect forged email origin IPs and relay servers'
        ]
      },
      {
        title: 'Reporting suspicious emails',
        duration: '5 min',
        youtubeId: 'JlQovysQBn0',
        description: 'Official CISA guidance on reporting phishing attempts, isolating suspicious attachments, and notifying security teams.',
        objectives: [
          'Follow corporate phishing incident response protocols',
          'Safely report suspicious emails without opening links',
          'Help security teams block threat campaigns quickly'
        ]
      },
      {
        title: 'Real-world phishing examples',
        duration: '8 min',
        youtubeId: 'Y7zNlEMDmI4',
        description: 'Examine actual real-world phishing campaigns targeting corporate credentials, wire transfers, and HR portals.',
        objectives: [
          'Analyze real corporate spear-phishing case studies',
          'Spot credential harvesting landing page indicators',
          'Recognize urgency triggers in wire transfer scams'
        ]
      }
    ]
  },
  {
    id: 2,
    title: 'URL Safety & Identification',
    icon: '🔗',
    level: 'Beginner',
    duration: '35 min',
    category: 'URL',
    lessons: [
      {
        title: 'Understanding suspicious URLs',
        duration: '6 min',
        youtubeId: 'AwYVRUqS3x0',
        description: 'Learn how to dissect website URLs, analyze domain structures, and spot malicious link patterns before clicking.',
        objectives: [
          'Identify primary domain names versus subdomains',
          'Detect excessive hyphens and special characters',
          'Recognize suspicious query parameters and redirects'
        ]
      },
      {
        title: 'HTTPS vs HTTP security',
        duration: '5 min',
        youtubeId: 'VQxp0P40jMg',
        description: 'Understand the encryption provided by HTTPS/TLS and learn why HTTPS alone does not guarantee a site is legitimate.',
        objectives: [
          'Differentiate HTTP unencrypted traffic from HTTPS',
          'Understand SSL/TLS certificate validation principles',
          'Recognize phishing sites operating with valid HTTPS certificates'
        ]
      },
      {
        title: 'Domain spoofing',
        duration: '6 min',
        youtubeId: 'LBLfu6Z8Mg0',
        description: 'Examine how attackers register typosquatting domains and manipulate DNS records to mimic corporate websites.',
        objectives: [
          'Identify typosquatting and brand impersonation tactics',
          'Detect character swaps in corporate domain names',
          'Verify domain ownership using threat intelligence'
        ]
      },
      {
        title: 'Homograph/lookalike domains',
        duration: '5 min',
        youtubeId: 'uFpKAbD9QAM',
        description: 'Explore Internationalized Domain Name (IDN) homograph attacks where non-Latin characters impersonate real domains.',
        objectives: [
          'Understand Punycode encoding in lookalike URLs',
          'Detect Cyrillic and Greek character substitutions',
          'Configure browser Punycode display safeguards'
        ]
      },
      {
        title: 'Safe URL checking',
        duration: '5 min',
        youtubeId: 'WWFCHBmRM80',
        description: 'Practical steps to safely hover over links, inspect redirected URLs, and utilize automated URL scanners.',
        objectives: [
          'Master the link hover inspection technique',
          'Use automated URL reputational scanners',
          'Safely expand shortened URLs before visiting'
        ]
      }
    ]
  },
  {
    id: 3,
    title: 'Password Security & MFA',
    icon: '🔐',
    level: 'Beginner',
    duration: '30 min',
    category: 'Auth',
    lessons: [
      {
        title: 'Strong password practices',
        duration: '5 min',
        youtubeId: 'TvrFpAFitQ0',
        description: 'Master passphrases, length-over-complexity rules, and password reuse prevention techniques.',
        objectives: [
          'Create memorable, high-entropy passphrases',
          'Understand why password length trumps arbitrary complexity',
          'Prevent credential stuffing by avoiding password reuse'
        ]
      },
      {
        title: 'Password managers',
        duration: '6 min',
        youtubeId: 'wcDtLMraTkQ',
        description: 'Setup and best practices for enterprise password managers to store and auto-fill strong unique credentials.',
        objectives: [
          'Understand zero-knowledge encryption architecture',
          'Configure secure master passwords and recovery keys',
          'Leverage automated credential generation and autofill'
        ]
      },
      {
        title: 'Multi-factor authentication',
        duration: '5 min',
        youtubeId: 'YuvIe4rjfnI',
        description: 'Overview of MFA layers including Authenticator apps, hardware security keys (FIDO2), and push notifications.',
        objectives: [
          'Compare SMS OTPs vs TOTP Authenticator apps vs Security Keys',
          'Understand why MFA blocks 99% of automated account attacks',
          'Configure backup authentication methods safely'
        ]
      },
      {
        title: 'Account takeover attacks',
        duration: '7 min',
        youtubeId: 'dCR8tz7ATYo',
        description: 'Understand how hackers execute account takeover (ATO) attacks and how enterprise security controls defend logins.',
        objectives: [
          'Identify credential stuffing and brute-force indicators',
          'Recognize MFA fatigue (prompt bombing) attacks',
          'Respond effectively if credentials are compromised'
        ]
      },
      {
        title: 'Protecting credentials',
        duration: '6 min',
        youtubeId: 'Q8XOf-PROyQ',
        description: 'Defend against One-Time Password (OTP) interception, phishing proxies (Adversary-in-the-Middle), and session hijacking.',
        objectives: [
          'Never share OTP tokens over phone, email, or chat',
          'Recognize AiTM phishing proxy login pages',
          'Verify official login domain URLs before entering passwords'
        ]
      }
    ]
  },
  {
    id: 4,
    title: 'Social Engineering Defense',
    icon: '🧠',
    level: 'Intermediate',
    duration: '60 min',
    category: 'Social',
    lessons: [
      {
        title: 'What is social engineering?',
        duration: '8 min',
        youtubeId: 'g7CLAvAlZJ8',
        description: 'Learn how cybercriminals exploit human psychology, trust, authority, and urgency to bypass technical security controls.',
        objectives: [
          'Understand the core psychological triggers used by attackers',
          'Recognize why humans are often targeted over software',
          'Build an active security mindset across daily operations'
        ]
      },
      {
        title: 'Manipulation techniques',
        duration: '7 min',
        youtubeId: 'lEK84lV6dxs',
        description: 'Deconstruct authority, scarcity, fear, and reciprocity tactics used in corporate social engineering.',
        objectives: [
          'Identify artificial urgency created in payment requests',
          'Recognize authority impersonation from executives or IT',
          'Resist high-pressure tactics demanding policy exceptions'
        ]
      },
      {
        title: 'Impersonation attacks',
        duration: '6 min',
        youtubeId: '9aeOppv3acA',
        description: 'Detect attackers posing as vendors, executives, IT support, or legal authorities via email, phone, or messaging.',
        objectives: [
          'Spot vendor invoice & bank account update scams',
          'Verify out-of-band communication channels',
          'Enforce strict identity verification for sensitive actions'
        ]
      },
      {
        title: 'Pretexting',
        duration: '6 min',
        youtubeId: 'LZLuLBrPNVU',
        description: 'Analyze scenario-based pretexting attacks where adversaries build fabricated stories to extract corporate data.',
        objectives: [
          'Identify pretexting scenarios used in HR and payroll fraud',
          'Question unsolicited information requests politely',
          'Verify caller identities independently before sharing data'
        ]
      },
      {
        title: 'How employees should respond',
        duration: '7 min',
        youtubeId: '5UKsry7m0eM',
        description: 'Actionable response protocol for employees when encountering suspicious phone calls, emails, or physical visits.',
        objectives: [
          'Apply the "Pause, Verify, Report" framework',
          'Escalate suspicious incidents to IT Security immediately',
          'Maintain a zero-blame, proactive security reporting culture'
        ]
      }
    ]
  },
  {
    id: 5,
    title: 'QR Code Phishing',
    icon: '📱',
    level: 'Intermediate',
    duration: '40 min',
    category: 'QR',
    lessons: [
      {
        title: 'What is QR phishing?',
        duration: '6 min',
        youtubeId: 'dCQWdVxR_yA',
        description: 'Understand "Quishing" — how malicious QR codes hide dangerous URLs in physical flyers, emails, and parking meters.',
        objectives: [
          'Understand why QR codes bypass email security filters',
          'Recognize physical and digital Quishing deployment points',
          'Identify mobile threat surfaces created by QR scanning'
        ]
      },
      {
        title: 'Malicious QR codes',
        duration: '5 min',
        youtubeId: 'jmWIs0-Mn6Q',
        description: 'Inspect tampered physical QR stickers and embedded email QR codes used to harvest mobile credentials.',
        objectives: [
          'Detect physical stickers placed over legitimate QR codes',
          'Analyze embedded QR codes in PDF attachments',
          'Spot fake MFA reset and corporate login QR prompts'
        ]
      },
      {
        title: 'QR code redirection attacks',
        duration: '6 min',
        youtubeId: 'vpdko8LF3V4',
        description: 'Trace how QR codes redirect mobile browsers through malicious tracking domains to credential harvesting pages.',
        objectives: [
          'Inspect full target URLs before opening QR links',
          'Detect multi-hop mobile URL redirections',
          'Avoid entering credentials on mobile browsers from QR codes'
        ]
      },
      {
        title: 'Mobile phishing',
        duration: '5 min',
        youtubeId: 'FwWL5-Hzfn0',
        description: 'Understand how mobile screen sizes hide full URL strings and SSL certificates, making mobile users vulnerable.',
        objectives: [
          'Recognize mobile browser UI limitations',
          'Enable mobile URL preview safeguards',
          'Use enterprise mobile threat defense tools'
        ]
      },
      {
        title: 'Safe QR scanning',
        duration: '5 min',
        youtubeId: 'P3CXpjntuOA',
        description: 'Best practices for scanning QR codes safely on corporate and personal mobile devices.',
        objectives: [
          'Use secure scanner apps that preview full destination URLs',
          'Never scan unverified QR codes in public or unsolicited emails',
          'Report suspicious QR codes to security teams immediately'
        ]
      }
    ]
  },
  {
    id: 6,
    title: 'Smishing — SMS Attacks',
    icon: '💬',
    level: 'Intermediate',
    duration: '35 min',
    category: 'Smishing',
    lessons: [
      {
        title: 'What is smishing?',
        duration: '5 min',
        youtubeId: 'ykP-9gFkIcs',
        description: 'Explore SMS Phishing (Smishing) — fake text messages impersonating banks, package delivery, or corporate IT.',
        objectives: [
          'Understand SMS spoofing and shortcode manipulation',
          'Recognize urgent text prompts demanding immediate action',
          'Identify malicious shortened links sent via SMS'
        ]
      },
      {
        title: 'Fake delivery messages',
        duration: '5 min',
        youtubeId: '0Hhyjk_og04',
        description: 'Deconstruct fake USPS, FedEx, and DHL package tracking text messages containing malicious links.',
        objectives: [
          'Spot fake package tracking SMS scams',
          'Verify delivery notifications through official apps/portals',
          'Avoid clicking unverified tracking links in text messages'
        ]
      },
      {
        title: 'Bank/payment SMS scams',
        duration: '5 min',
        youtubeId: 'Xn0DOAvODYc',
        description: 'Identify fraudulent bank alert texts claiming unauthorized charges or frozen accounts to steal card data.',
        objectives: [
          'Recognize fake fraud alert text messages',
          'Call the official phone number on your bank card to verify',
          'Never reply with sensitive PINs, passwords, or OTPs'
        ]
      },
      {
        title: 'Malicious links in SMS',
        duration: '6 min',
        youtubeId: 'KA59lHouk0I',
        description: 'Examine mobile malware payloads (Android APKs, iOS profile exploits) delivered through SMS text links.',
        objectives: [
          'Understand mobile malware installation vectors via SMS',
          'Inspect shortened links (bit.ly, tinyurl) sent via SMS',
          'Configure mobile OS message filtering safeguards'
        ]
      },
      {
        title: 'Reporting suspicious messages',
        duration: '5 min',
        youtubeId: 'CMyyXpZGntw',
        description: 'How to report smishing texts to mobile carriers (7726 / SPAM) and enterprise security operations.',
        objectives: [
          'Forward spam/smishing texts to 7726 (SPAM)',
          'Block malicious sender numbers on iOS and Android',
          'Report mobile phishing attempts to corporate IT Security'
        ]
      }
    ]
  },
  {
    id: 7,
    title: 'Vishing — Voice Phishing',
    icon: '📞',
    level: 'Advanced',
    duration: '50 min',
    category: 'Vishing',
    lessons: [
      {
        title: 'What is vishing?',
        duration: '6 min',
        youtubeId: '-XQ5GrpWiqk',
        description: 'Master Voice Phishing (Vishing) defense — telephone scams impersonating bank fraud departments or tech support.',
        objectives: [
          'Understand caller ID spoofing technology',
          'Recognize urgency and authority manipulation over phone',
          'Identify voice social engineering tactics'
        ]
      },
      {
        title: 'Caller impersonation',
        duration: '6 min',
        youtubeId: 'F2Om9l89QN0',
        description: 'Examine how scammers spoof caller IDs to display legitimate corporate, bank, or government phone numbers.',
        objectives: [
          'Understand why Caller ID numbers cannot be trusted blindly',
          'Spot callers requesting immediate credential or OTP disclosure',
          'Hang up and call back using official published numbers'
        ]
      },
      {
        title: 'Fake bank/support calls',
        duration: '7 min',
        youtubeId: 'QkktrLvjxfw',
        description: 'Analyze fake IT Helpdesk and bank fraud department calls requesting remote desktop access or password resets.',
        objectives: [
          'Refuse unsolicited remote desktop access requests (AnyDesk, TeamViewer)',
          'Verify IT support personnel through official corporate chat',
          'Never disclose passwords or MFA tokens over phone calls'
        ]
      },
      {
        title: 'Social engineering over phone',
        duration: '6 min',
        youtubeId: 'ksYaFGn8Lik',
        description: 'Explore AI voice cloning (deepfake audio) and sophisticated phone pretexting targeting corporate employees.',
        objectives: [
          'Understand AI voice cloning risks in executive impersonation',
          'Enforce strict out-of-band verification for wire transfers',
          'Challenge callers requesting policy exceptions calmly and firmly'
        ]
      },
      {
        title: 'How to respond safely',
        duration: '6 min',
        youtubeId: 'DGlthoSCr_w',
        description: 'Step-by-step response protocol for handling vishing attempts on corporate desk phones and mobile devices.',
        objectives: [
          'Politely decline to provide sensitive data over unsolicited calls',
          'Record call details (time, number, caller claims) for IT',
          'Report vishing attempts to Security Operations immediately'
        ]
      }
    ]
  }
]

export default function Training() {
  const { t } = useTranslation()
  const [selectedCourse, setSelectedCourse] = useState<Course>(COURSES[0])
  const [currentLessonIndex, setCurrentLessonIndex] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [updating, setUpdating] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  // Dynamic progress state loaded directly from MongoDB backend API
  const [myAssignments, setMyAssignments] = useState<TrainingAssignmentItem[]>([])
  const [progressData, setProgressData] = useState<TrainingProgressResponse>({
    userEmail: '',
    completedLessons: {},
    quizScores: {},
    overallProgress: 0,
    completedCoursesCount: 0,
    certificatesEarned: 0
  })

  // Fetch training progress from backend on component mount
  const loadProgress = async () => {
    setLoading(true)
    setError('')
    try {
      const [data, assignData] = await Promise.all([
        fetchTrainingProgress().catch(() => null),
        fetchMyTrainingAssignments().catch(() => [])
      ])
      if (data) {
        setProgressData(data)
      }
      if (assignData) {
        setMyAssignments(assignData)
      }
    } catch (err) {
      console.warn('Backend progress fetch warning:', err)
      if (err instanceof ApiError) {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProgress()
  }, [])

  // Calculate completed lessons array for current selected course
  const completedInSelected: number[] =
    progressData.completedLessons[String(selectedCourse.id)] || []

  // Check if current lesson is completed
  const isCurrentLessonCompleted = completedInSelected.includes(currentLessonIndex)

  // Current active lesson object
  const activeLesson = selectedCourse.lessons[currentLessonIndex] || selectedCourse.lessons[0]

  // Calculate course completion percentage
  const selectedCourseProgressPct = Math.round((completedInSelected.length / selectedCourse.lessons.length) * 100)
  const isCourse100PercentComplete = completedInSelected.length >= selectedCourse.lessons.length

  // Handler for marking lesson complete
  const handleMarkComplete = async () => {
    if (updating) return
    setUpdating(true)
    try {
      const updated = await markLessonComplete(selectedCourse.id, currentLessonIndex)
      if (updated) {
        setProgressData(updated)
      }
      // Auto-advance to next lesson if available
      if (currentLessonIndex < selectedCourse.lessons.length - 1) {
        setCurrentLessonIndex(prev => prev + 1)
      }
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Could not save progress to server.')
    } finally {
      setUpdating(false)
    }
  }

  // Handler for Certificate Download
  const handleDownloadCertificate = () => {
    const user = getStoredUser()
    const userName = user?.name || user?.email || 'Employee'
    const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    const certId = `CERT-PG-${selectedCourse.id}-${Math.floor(100000 + Math.random() * 900000)}`

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Certificate of Completion - ${selectedCourse.title}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&display=swap');
          body {
            font-family: 'Inter', sans-serif;
            margin: 0;
            padding: 40px;
            background: #0b0f19;
            color: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 90vh;
          }
          .certificate {
            width: 800px;
            padding: 50px;
            background: #111827;
            border: 4px solid #2563eb;
            border-radius: 16px;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
            text-align: center;
            position: relative;
          }
          .badge-logo {
            font-size: 48px;
            margin-bottom: 10px;
          }
          h1 {
            font-size: 28px;
            font-weight: 900;
            color: #3b82f6;
            letter-spacing: 2px;
            text-transform: uppercase;
            margin: 10px 0;
          }
          h2 {
            font-size: 16px;
            font-weight: 600;
            color: #94a3b8;
            margin-bottom: 30px;
          }
          .user-name {
            font-size: 32px;
            font-weight: 800;
            color: #ffffff;
            border-bottom: 2px solid #3b82f6;
            display: inline-block;
            padding-bottom: 8px;
            margin-bottom: 20px;
          }
          .cert-text {
            font-size: 14px;
            color: #cbd5e1;
            line-height: 1.6;
            margin-bottom: 30px;
          }
          .course-name {
            font-size: 22px;
            font-weight: 800;
            color: #10b981;
          }
          .footer {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #1f2937;
          }
          .cert-id {
            font-family: monospace;
            font-size: 12px;
            color: #64748b;
          }
          .signature {
            font-size: 14px;
            font-weight: 600;
            color: #94a3b8;
          }
        </style>
      </head>
      <body>
        <div class="certificate">
          <div class="badge-logo">🛡️</div>
          <h1>PhishGuard Enterprise AI</h1>
          <h2>Certificate of Security Completion</h2>
          <div class="cert-text">This certifies that</div>
          <div class="user-name">${userName}</div>
          <div class="cert-text">has successfully completed all lessons and requirements for</div>
          <div class="course-name">${selectedCourse.title}</div>
          <div class="footer">
            <div style="text-align: left;">
              <div class="cert-id">Certificate ID: ${certId}</div>
              <div class="cert-id">Issued Date: ${dateStr}</div>
            </div>
            <div>
              <div style="font-weight: 800; color: #3b82f6; font-size: 16px;">PhishGuard Security Council</div>
              <div class="signature">Verified Enterprise Security Training</div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `)
    printWindow.document.close()
    setTimeout(() => {
      printWindow.print()
    }, 500)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>{t('training.title')}</h1>
          <p style={{ fontSize: 15.5, color: 'var(--text-3)', marginTop: 4 }}>{t('training.subtitle')}</p>
        </div>

        {/* Top Progress Stat Cards */}
        <div className="card" style={{ padding: '10px 18px', display: 'flex', gap: 20 }}>
          {[
            { label: t('training.overallProgress'), value: `${progressData.overallProgress}%`, color: 'var(--blue)' },
            { label: t('training.completed'),        value: `${progressData.completedCoursesCount}/7`, color: 'var(--green)' },
            { label: t('training.certificates'),     value: `${progressData.certificatesEarned}`, color: 'var(--orange)' },
          ].map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 14, color: 'var(--text-3)', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 14px', background: 'var(--red-light)', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 8, fontSize: 15.5, color: 'var(--red)' }}>
          {error}
        </div>
      )}

      {/* Main Content Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '290px 1fr', gap: 16, alignItems: 'start' }}>

        {/* Left: 7 Course Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {COURSES.map(c => {
            const cCompleted: number[] = progressData.completedLessons[String(c.id)] || []
            const cPct = Math.round((cCompleted.length / c.lessons.length) * 100)
            const isSelected = selectedCourse.id === c.id

            return (
              <button
                key={c.id}
                onClick={() => {
                  setSelectedCourse(c)
                  setCurrentLessonIndex(0)
                }}
                style={{
                  padding: '13px 14px', borderRadius: 10, border: `1px solid ${isSelected ? 'var(--blue)' : 'var(--border)'}`,
                  background: isSelected ? 'var(--blue-light)' : 'var(--bg-card)',
                  cursor: 'pointer', textAlign: 'left',
                  boxShadow: 'var(--shadow)', transition: 'all 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{ fontSize: 18, flexShrink: 0 }}>{c.icon}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: isSelected ? 'var(--blue)' : 'var(--text)', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title}</div>
                    <div style={{ fontSize: 14, color: 'var(--text-3)', marginTop: 2 }}>{c.duration} · {c.level}</div>
                  </div>
                  {cPct === 100 && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.5" style={{ flexShrink: 0 }}>
                      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <div className="progress-bar">
                  <div className="progress-bar-fill" style={{ width: `${cPct}%`, background: cPct === 100 ? 'var(--green)' : 'var(--blue)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5 }}>
                  <span style={{ fontSize: 13.5, color: 'var(--text-3)' }}>{cPct}% complete ({cCompleted.length}/5)</span>
                  {cPct === 100 && <span style={{ fontSize: 13.5, color: 'var(--green)', fontWeight: 600 }}>✓ Passed</span>}
                </div>
              </button>
            )
          })}
        </div>

        {/* Right: Selected Course Area & Embedded Video Player */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Selected Course Header Banner */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 14 }}>
              <span style={{ fontSize: 32, flexShrink: 0 }}>{selectedCourse.icon}</span>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.01em', marginBottom: 4 }}>{selectedCourse.title}</h2>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span className={`badge badge-${selectedCourse.level === 'Beginner' ? 'green' : selectedCourse.level === 'Intermediate' ? 'blue' : 'orange'}`}>{selectedCourse.level}</span>
                  <span className="badge badge-gray">⏱ {selectedCourse.duration}</span>
                  {isCourse100PercentComplete && <span className="badge badge-green">✓ 100% Completed</span>}
                </div>
              </div>

              {/* Download Certificate Button — Only unlocked when course is 100% completed */}
              {isCourse100PercentComplete && (
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <button className="btn-secondary" onClick={handleDownloadCertificate} style={{ fontSize: 15, gap: 6, borderColor: 'var(--green)', color: 'var(--green)' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                    </svg>
                    Download Certificate
                  </button>
                </div>
              )}
            </div>

            <div className="progress-bar" style={{ height: 6, marginBottom: 8 }}>
              <div className="progress-bar-fill" style={{ width: `${selectedCourseProgressPct}%`, background: isCourse100PercentComplete ? 'var(--green)' : 'var(--blue)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 15, color: 'var(--text-3)' }}>{selectedCourseProgressPct}% complete · {completedInSelected.length}/{selectedCourse.lessons.length} lessons watched</span>
              <span style={{ fontSize: 15, color: 'var(--blue)', fontWeight: 600 }}>
                Lesson {currentLessonIndex + 1} of {selectedCourse.lessons.length}
              </span>
            </div>
          </div>

          {/* REAL EMBEDDED YOUTUBE VIDEO PLAYER & LESSON DETAILS */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', color: 'var(--blue)', letterSpacing: '0.05em' }}>
                  {selectedCourse.title} — Lesson {currentLessonIndex + 1}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)', marginTop: 2 }}>
                  {activeLesson.title}
                </h3>
              </div>
              <span className="badge badge-gray">⏱ {activeLesson.duration}</span>
            </div>

            {/* Video Player Container */}
            <div style={{
              position: 'relative',
              width: '100%',
              paddingTop: '56.25%', /* 16:9 Aspect Ratio */
              background: '#000000',
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
              marginBottom: 16
            }}>
              <iframe
                key={activeLesson.youtubeId}
                src={`https://www.youtube.com/embed/${activeLesson.youtubeId}?rel=0&modestbranding=1&autoplay=1`}
                title={activeLesson.title}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  border: 0
                }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            {/* Completion Action Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg)', padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 16 }}>
              <div style={{ fontSize: 15.5, color: 'var(--text-2)' }}>
                {isCurrentLessonCompleted ? (
                  <span style={{ color: 'var(--green)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                    Lesson Completed & Saved to MongoDB
                  </span>
                ) : (
                  <span>Watch the video above and click to complete this lesson</span>
                )}
              </div>

              <button
                className={isCurrentLessonCompleted ? "btn-secondary" : "btn-primary"}
                onClick={handleMarkComplete}
                disabled={updating}
                style={{ fontSize: 15.5, minWidth: 160 }}
              >
                {updating ? 'Saving…' : isCurrentLessonCompleted ? '✓ Mark Again / Next' : 'Mark Lesson Complete →'}
              </button>
            </div>

            {/* Lesson Summary & Learning Objectives */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, borderTop: '1px solid var(--border)', paddingTop: 16 }}>
              <div>
                <div className="section-title" style={{ fontSize: 15.5, marginBottom: 6 }}>Lesson Overview</div>
                <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6 }}>{activeLesson.description}</p>
              </div>

              <div>
                <div className="section-title" style={{ fontSize: 15.5, marginBottom: 6 }}>Learning Objectives</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {activeLesson.objectives.map((obj, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 15, color: 'var(--text-2)' }}>
                      <span style={{ color: 'var(--blue)', fontWeight: 800 }}>•</span>
                      <span>{obj}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Lessons List Navigation */}
          <div className="card" style={{ padding: 20 }}>
            <div className="section-title" style={{ marginBottom: 14 }}>Course Lessons ({selectedCourse.lessons.length})</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {selectedCourse.lessons.map((lesson, i) => {
                const isCompleted = completedInSelected.includes(i)
                const isCurrent = currentLessonIndex === i

                return (
                  <div
                    key={i}
                    onClick={() => setCurrentLessonIndex(i)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px',
                      borderRadius: 8, cursor: 'pointer', transition: 'all 0.1s ease',
                      background: isCurrent ? 'var(--blue-light)' : 'transparent',
                      border: `1px solid ${isCurrent ? 'var(--blue)' : 'transparent'}`,
                    }}
                  >
                    {/* Status Badge Icon */}
                    <div style={{
                      width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                      background: isCompleted ? 'var(--green-light)' : isCurrent ? 'var(--blue-light)' : 'var(--bg)',
                      border: `1px solid ${isCompleted ? 'rgba(22,163,74,0.3)' : isCurrent ? 'var(--blue)' : 'var(--border)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {isCompleted ? (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>
                      ) : isCurrent ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="var(--blue)"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                      ) : (
                        <span style={{ fontSize: 13.5, color: 'var(--text-3)' }}>{i + 1}</span>
                      )}
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15.5, color: isCurrent ? 'var(--blue)' : isCompleted ? 'var(--text-2)' : 'var(--text)', fontWeight: isCurrent ? 700 : 500 }}>
                        {lesson.title}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 14, color: 'var(--text-3)' }}>{lesson.duration}</span>
                      {isCompleted ? (
                        <span className="badge badge-green" style={{ fontSize: 13.5 }}>✓ Completed</span>
                      ) : isCurrent ? (
                        <span className="badge badge-blue" style={{ fontSize: 13.5 }}>▶ Playing</span>
                      ) : (
                        <span className="badge badge-gray" style={{ fontSize: 13.5 }}>○ Pending</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Knowledge Quiz Section */}
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div className="section-title" style={{ marginBottom: 4 }}>Knowledge Quiz</div>
                <div className="section-sub">
                  {isCourse100PercentComplete
                    ? 'Quiz Unlocked — All 5 video lessons completed'
                    : `Complete all 5 video lessons to unlock the quiz (${completedInSelected.length}/5 completed)`}
                </div>
              </div>

              {isCourse100PercentComplete ? (
                <span className="badge badge-green" style={{ fontSize: 15, padding: '6px 12px' }}>✓ Passed — 100% Score</span>
              ) : (
                <button className="btn-primary" disabled style={{ fontSize: 15, opacity: 0.5 }}>Take Quiz (Locked)</button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
