import { CircleUserRound } from 'lucide-react'
import { useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import thinkingMascot from '../../assets/img/thinking.png'
import { FirstAccessGuideContext, useFirstAccessGuideAction, useFirstAccessGuideTarget } from '../../components/FirstAccessGuide/FirstAccessGuideContext'
import './HomeTemple.css'

const candleRoutes = { history: '/grade', questionnaire: '/questionario', plan: '/semana' }
const candleActions = { history: 'open-history', questionnaire: 'open-questionnaire', plan: 'open-plan' }

export default function HomeTemple({ studentName, institutional, preparation, error, recommendationLoading = false, recommendationError = false, onStartRecommendation }) {
  const navigate = useNavigate()
  const guide = useContext(FirstAccessGuideContext)?.homeMascot
  const completeGuideAction = useFirstAccessGuideAction()
  const historyGuideRef = useFirstAccessGuideTarget('first-access-history')
  const questionnaireGuideRef = useFirstAccessGuideTarget('first-access-questionnaire')
  const planGuideRef = useFirstAccessGuideTarget('first-access-plan')
  const recommendationGuideRef = useFirstAccessGuideTarget('first-access-recommendation')
  const homeMascotRef = useFirstAccessGuideTarget('first-access-home-mascot')

  function openCandle(key) {
    completeGuideAction(candleActions[key])
    navigate(candleRoutes[key])
  }

  function startRecommendation() {
    if (!preparation.enabled || recommendationLoading) return
    onStartRecommendation()
  }

  return (
    <section className="home-temple" aria-label="Seu espaço de planejamento">
<svg aria-hidden="true" className="bg-svg" viewBox="0 0 380 752" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <radialGradient id="home-temple-sky" cx="50%" cy="20%" r="62%">
              <stop offset="0%" stopColor="#14415e" stopOpacity=".48"/>
              <stop offset="60%" stopColor="#061d30" stopOpacity=".18"/>
              <stop offset="100%" stopColor="#031727" stopOpacity="0"/>
            </radialGradient>
            <linearGradient id="home-temple-shaft" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#071a2b"/>
              <stop offset="35%" stopColor="#1a4866"/>
              <stop offset="68%" stopColor="#103149"/>
              <stop offset="100%" stopColor="#061625"/>
            </linearGradient>
            <linearGradient id="home-temple-portal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#20cee5" stopOpacity=".46"/>
              <stop offset="58%" stopColor="#25d5a2" stopOpacity=".22"/>
              <stop offset="100%" stopColor="#0c2f47" stopOpacity=".08"/>
            </linearGradient>
            <linearGradient id="home-temple-walk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#164461"/>
              <stop offset="38%" stopColor="#0f3048"/>
              <stop offset="80%" stopColor="#092134"/>
              <stop offset="100%" stopColor="#061828"/>
            </linearGradient>
            <linearGradient id="home-temple-runner" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1a4f70" stopOpacity=".68"/>
              <stop offset="50%" stopColor="#0d2a40" stopOpacity=".62"/>
              <stop offset="100%" stopColor="#071b2c" stopOpacity=".75"/>
            </linearGradient>
            <radialGradient id="home-temple-spill" cx="50%" cy="0%" r="72%">
              <stop offset="0%" stopColor="#20cee5" stopOpacity=".3"/>
              <stop offset="55%" stopColor="#20cee5" stopOpacity=".06"/>
              <stop offset="100%" stopColor="#20cee5" stopOpacity="0"/>
            </radialGradient>
          </defs>


          <rect width="380" height="752" fill="#031727"/>
          <rect width="380" height="540" fill="url(#home-temple-sky)"/>
          <circle cx="96" cy="126" r="1.1" fill="#9cc0d6" opacity=".5"/>
          <circle cx="284" cy="120" r="1.2" fill="#5ae8fb" opacity=".55"/>
          <circle cx="144" cy="166" r="1" fill="#f4f8fc" opacity=".45"/>


          <rect x="0" y="572" width="380" height="180" fill="#04121f"/>


          <polygon points="90,576 106,576 32,752 12,752" fill="#17415c"/>
          <polygon points="274,576 290,576 368,752 348,752" fill="#17415c"/>
          <polygon points="106,576 274,576 348,752 32,752" fill="url(#home-temple-walk)"/>
          <polygon points="134,576 246,576 296,752 84,752" fill="url(#home-temple-runner)"/>
          <line x1="106" y1="576" x2="32" y2="752" stroke="#327394" strokeWidth="1.4"/>
          <line x1="274" y1="576" x2="348" y2="752" stroke="#327394" strokeWidth="1.4"/>
          <ellipse cx="190" cy="596" rx="134" ry="48" fill="url(#home-temple-spill)"/>


          <path d="M 110 568 L 110 356 A 80 80 0 0 1 270 356 L 270 568 Z" fill="url(#home-temple-portal)" stroke="#49e2f5" strokeWidth="2"/>
          <path d="M 98 568 L 98 354 A 92 92 0 0 1 282 354 L 282 568" fill="none" stroke="#285976" strokeWidth="2.2"/>
          <g stroke="#20cee5" strokeOpacity=".28" strokeWidth="1">
            <line x1="110" y1="356" x2="98" y2="354"/><line x1="122" y1="316" x2="112" y2="310"/>
            <line x1="146" y1="288" x2="140" y2="278"/><line x1="234" y1="288" x2="240" y2="278"/>
            <line x1="258" y1="316" x2="268" y2="310"/><line x1="270" y1="356" x2="282" y2="354"/>
          </g>

          <polygon points="100,568 280,568 288,579 92,579" fill="#184a68"/>
          <line x1="100" y1="568" x2="280" y2="568" stroke="#5ae8fb" strokeOpacity=".58" strokeWidth="1.2"/>
          <polygon points="90,579 290,579 300,591 80,591" fill="#123954"/>
          <line x1="90" y1="579" x2="290" y2="579" stroke="#2d6482" strokeWidth="1"/>
          <polygon points="80,591 300,591 312,604 68,604" fill="#0e2d43"/>


          <g>
            <rect x="82" y="294" width="18" height="278" fill="url(#home-temple-shaft)" stroke="#214963"/>
            <line x1="88" y1="296" x2="88" y2="570" stroke="#49e2f5" strokeOpacity=".2"/><line x1="94" y1="296" x2="94" y2="570" stroke="#f4f8fc" strokeOpacity=".12"/>
            <polygon points="76,278 106,278 102,290 80,290" fill="#174461" stroke="#316c8c"/>
            <rect x="79" y="290" width="24" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="77" y1="278" x2="105" y2="278" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="78" y="572" width="26" height="9" rx="2" fill="#11324a" stroke="#244d66"/>

            <rect x="280" y="294" width="18" height="278" fill="url(#home-temple-shaft)" stroke="#214963"/>
            <line x1="286" y1="296" x2="286" y2="570" stroke="#f4f8fc" strokeOpacity=".12"/><line x1="292" y1="296" x2="292" y2="570" stroke="#49e2f5" strokeOpacity=".2"/>
            <polygon points="274,278 304,278 300,290 278,290" fill="#174461" stroke="#316c8c"/>
            <rect x="277" y="290" width="24" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="275" y1="278" x2="303" y2="278" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="276" y="572" width="26" height="9" rx="2" fill="#11324a" stroke="#244d66"/>
          </g>


          <g>
            <rect x="46" y="242" width="26" height="366" fill="url(#home-temple-shaft)" stroke="#265470"/>
            <line x1="53" y1="244" x2="53" y2="606" stroke="#49e2f5" strokeOpacity=".24"/><line x1="59" y1="244" x2="59" y2="606" stroke="#f4f8fc" strokeOpacity=".14"/><line x1="65" y1="244" x2="65" y2="606" stroke="#04121f" strokeOpacity=".45"/>
            <polygon points="40,226 78,226 74,238 44,238" fill="#174461" stroke="#316c8c"/>
            <rect x="43" y="238" width="32" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="41" y1="226" x2="77" y2="226" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="42" y="606" width="34" height="6" rx="1.5" fill="#153c57" stroke="#285673"/>
            <rect x="39" y="612" width="40" height="8" rx="2" fill="#0f2d43" stroke="#224962"/>

            <rect x="308" y="242" width="26" height="366" fill="url(#home-temple-shaft)" stroke="#265470"/>
            <line x1="315" y1="244" x2="315" y2="606" stroke="#04121f" strokeOpacity=".45"/><line x1="321" y1="244" x2="321" y2="606" stroke="#f4f8fc" strokeOpacity=".14"/><line x1="327" y1="244" x2="327" y2="606" stroke="#49e2f5" strokeOpacity=".24"/>
            <polygon points="302,226 340,226 336,238 306,238" fill="#174461" stroke="#316c8c"/>
            <rect x="305" y="238" width="32" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="303" y1="226" x2="339" y2="226" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="304" y="606" width="34" height="6" rx="1.5" fill="#153c57" stroke="#285673"/>
            <rect x="301" y="612" width="40" height="8" rx="2" fill="#0f2d43" stroke="#224962"/>
          </g>


          <g>
            <rect x="0" y="180" width="36" height="476" fill="url(#home-temple-shaft)" stroke="#2b5d7a"/>
            <line x1="9" y1="182" x2="9" y2="654" stroke="#49e2f5" strokeOpacity=".26" strokeWidth="1.2"/><line x1="18" y1="182" x2="18" y2="654" stroke="#f4f8fc" strokeOpacity=".16" strokeWidth="1.2"/><line x1="27" y1="182" x2="27" y2="654" stroke="#04121f" strokeOpacity=".5" strokeWidth="1.2"/>
            <polygon points="-6,164 42,164 38,176 -2,176" fill="#174461" stroke="#316c8c"/>
            <rect x="-3" y="176" width="42" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="-5" y1="164" x2="41" y2="164" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="0" y="654" width="41" height="8" rx="2" fill="#16405c" stroke="#2c5e7c"/>
            <rect x="0" y="662" width="46" height="12" rx="2" fill="#0e2c42" stroke="#234c66"/>

            <rect x="344" y="180" width="36" height="476" fill="url(#home-temple-shaft)" stroke="#2b5d7a"/>
            <line x1="353" y1="182" x2="353" y2="654" stroke="#04121f" strokeOpacity=".5" strokeWidth="1.2"/><line x1="362" y1="182" x2="362" y2="654" stroke="#f4f8fc" strokeOpacity=".16" strokeWidth="1.2"/><line x1="371" y1="182" x2="371" y2="654" stroke="#49e2f5" strokeOpacity=".26" strokeWidth="1.2"/>
            <polygon points="338,164 386,164 382,176 342,176" fill="#174461" stroke="#316c8c"/>
            <rect x="341" y="176" width="42" height="4" rx="1.5" fill="#20cee5" fillOpacity=".45"/>
            <line x1="339" y1="164" x2="385" y2="164" stroke="#5ae8fb" strokeOpacity=".6" strokeWidth="1.2"/>
            <rect x="339" y="654" width="41" height="8" rx="2" fill="#16405c" stroke="#2c5e7c"/>
            <rect x="334" y="662" width="46" height="12" rx="2" fill="#0e2c42" stroke="#234c66"/>
          </g>
        </svg>
      <button className="profile-icon" type="button" onClick={() => navigate('/perfil')} aria-label="Abrir perfil"><CircleUserRound size={17} /></button>
      <header className="greeting">
        <h1>Olá, {studentName}</h1>
        <p>Toque nas velas para revisar ou gere sua recomendação</p>
      </header>
      {(error || guide?.error) && <p className="home-temple__error" role={recommendationError ? 'alert' : 'status'}>{error || guide?.error}</p>}
      <button ref={homeMascotRef} type="button" className="cat-anchor" onClick={(event) => guide?.onActivate(event.currentTarget)} aria-label={guide?.label || 'Abrir atalhos do Salomão'} aria-busy={guide?.checking || false}>
        <img className="cat-hero" src={guide?.imageSrc || thinkingMascot} alt="" />
        <span className="cat-shadow" aria-hidden="true" />
      </button>
<button ref={questionnaireGuideRef} type="button" className="sconce sconce-t tone-p" data-candle="questionnaire" data-lit={String(preparation.questionnaire)} aria-label={`Momento · Questionário · ${preparation.questionnaire ? 'etapa concluída' : 'etapa pendente'}`} onClick={() => openCandle('questionnaire')}>
<svg aria-hidden="true" width="72" height="80" viewBox="0 0 72 80">
            <defs>
              <radialGradient id="home-temple-halo-p" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#afa5f5" stopOpacity=".5"/>
                <stop offset="55%" stopColor="#afa5f5" stopOpacity=".18"/>
                <stop offset="100%" stopColor="#afa5f5" stopOpacity="0"/>
              </radialGradient>
            </defs>

            <g className="halo-group">
              <circle cx="36" cy="28" r="28" fill="url(#home-temple-halo-p)" className="halo-pulse"/>
              <circle cx="36" cy="28" r="23" fill="none" stroke="#afa5f5" strokeOpacity=".55" strokeWidth="1.3" className="halo-pulse"/>
            </g>

            <g className="flame-group">
              <path className="anim-flame-2" d="M 36 8 Q 42 18 36 27 Q 30 18 36 8 Z" fill="#afa5f5"/>
              <path className="anim-flame-2" d="M 36 14 Q 39 20 36 25 Q 33 20 36 14 Z" fill="#f5f2ff"/>
            </g>

            <line className="wick-unlit" x1="36" y1="22" x2="36" y2="27" stroke="#6e94ad" strokeWidth="1.6" strokeLinecap="round"/>

            <rect className="candle-shell" x="26" y="27" width="20" height="27" rx="5" fill="#162c4f" stroke="#afa5f5" strokeWidth="1.5"/>
            <g className="candle-icon" transform="translate(30 34) scale(.5)" fill="none" stroke="#afa5f5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/></g>

            <path d="M 18 54 L 54 54 L 49 62 L 23 62 Z" fill="#184764" stroke="#316c8d"/>
            <polygon points="25,62 47,62 42,74 30,74" fill="#103149" stroke="#285976"/>
            <line x1="20" y1="54" x2="52" y2="54" stroke="#5ae8fb" strokeOpacity=".5"/>
          </svg>
<span className="lbl-slot tint-btn">Momento <i aria-hidden="true">›</i></span>
</button>
<button ref={historyGuideRef} type="button" className="sconce sconce-l tone-g" data-candle="history" data-lit={String(preparation.history)} aria-label={`Trajetória · ${institutional ? 'Histórico UFSM' : 'Histórico'} · ${preparation.history ? 'etapa concluída' : 'etapa pendente'}`} onClick={() => openCandle('history')}>
<svg aria-hidden="true" width="86" height="94" viewBox="0 0 86 94">
            <defs>
              <radialGradient id="home-temple-halo-g" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#25d5a2" stopOpacity=".48"/>
                <stop offset="55%" stopColor="#25d5a2" stopOpacity=".17"/>
                <stop offset="100%" stopColor="#25d5a2" stopOpacity="0"/>
              </radialGradient>
            </defs>

            <ellipse className="col-reflect" cx="14" cy="46" rx="18" ry="28" fill="#25d5a2" opacity=".16"/>

            <rect x="2" y="46" width="9" height="44" rx="2.5" fill="#174461" stroke="#327091"/>
            <circle cx="6.5" cy="53" r="1.4" fill="#5ae8fb" opacity=".7"/>
            <circle cx="6.5" cy="83" r="1.4" fill="#5ae8fb" opacity=".7"/>
            <path d="M 11 62 L 54 62" stroke="#2d6b8c" strokeWidth="4" strokeLinecap="round"/>
            <path d="M 11 81 Q 33 81 47 64" fill="none" stroke="#1e5372" strokeWidth="3.2" strokeLinecap="round"/>
            <path d="M 11 81 Q 33 81 47 64" fill="none" stroke="#49e2f5" strokeOpacity=".35" strokeWidth="1"/>

            <g className="halo-group">
              <circle cx="54" cy="30" r="29" fill="url(#home-temple-halo-g)" className="halo-pulse"/>
              <circle cx="54" cy="30" r="24" fill="none" stroke="#25d5a2" strokeOpacity=".55" strokeWidth="1.35" className="halo-pulse"/>
            </g>

            <g className="flame-group">
              <path className="anim-flame" d="M 54 8 Q 61 19 54 30 Q 47 19 54 8 Z" fill="#25d5a2"/>
              <path className="anim-flame" d="M 54 15 Q 57.5 21 54 27 Q 50.5 21 54 15 Z" fill="#e6fff6"/>
            </g>

            <line className="wick-unlit" x1="54" y1="25" x2="54" y2="30" stroke="#6e94ad" strokeWidth="1.6" strokeLinecap="round"/>

            <rect className="candle-shell" x="43" y="30" width="22" height="29" rx="5" fill="#10354f" stroke="#25d5a2" strokeWidth="1.5"/>
            <g className="candle-icon" transform="translate(48 38) scale(.5)" fill="none" stroke="#25d5a2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5C8 2 3 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-4-2-7-1-10 1v16"/></g>
            <path d="M 38 59 L 70 59 L 66 65 L 42 65 Z" fill="#1a4a68" stroke="#327091"/>
          </svg>
<span className="lbl-slot tint-btn">Trajetória <i aria-hidden="true">›</i></span>
</button>
<button ref={planGuideRef} type="button" className="sconce sconce-r tone-c" data-candle="plan" data-lit={String(preparation.plan)} aria-label={`Agenda · Cronograma · ${preparation.plan ? 'etapa concluída' : 'etapa pendente'}`} onClick={() => openCandle('plan')}>
<svg aria-hidden="true" width="86" height="94" viewBox="0 0 86 94">
            <defs>
              <radialGradient id="home-temple-halo-c" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#20cee5" stopOpacity=".48"/>
                <stop offset="55%" stopColor="#20cee5" stopOpacity=".17"/>
                <stop offset="100%" stopColor="#20cee5" stopOpacity="0"/>
              </radialGradient>
            </defs>
            <ellipse className="col-reflect" cx="72" cy="46" rx="18" ry="28" fill="#20cee5" opacity=".16"/>

            <rect x="75" y="46" width="9" height="44" rx="2.5" fill="#174461" stroke="#327091"/>
            <circle cx="79.5" cy="53" r="1.4" fill="#5ae8fb" opacity=".7"/>
            <circle cx="79.5" cy="83" r="1.4" fill="#5ae8fb" opacity=".7"/>
            <path d="M 75 62 L 32 62" stroke="#2d6b8c" strokeWidth="4" strokeLinecap="round"/>
            <path d="M 75 81 Q 53 81 39 64" fill="none" stroke="#1e5372" strokeWidth="3.2" strokeLinecap="round"/>
            <path d="M 75 81 Q 53 81 39 64" fill="none" stroke="#49e2f5" strokeOpacity=".35" strokeWidth="1"/>

            <g className="halo-group">
              <circle cx="32" cy="30" r="29" fill="url(#home-temple-halo-c)" className="halo-pulse"/>
              <circle cx="32" cy="30" r="24" fill="none" stroke="#20cee5" strokeOpacity=".55" strokeWidth="1.35" className="halo-pulse"/>
            </g>

            <g className="flame-group">
              <path className="anim-flame-2" d="M 32 8 Q 39 19 32 30 Q 25 19 32 8 Z" fill="#20cee5"/>
              <path className="anim-flame-2" d="M 32 15 Q 35.5 21 32 27 Q 28.5 21 32 15 Z" fill="#e8fbff"/>
            </g>

            <line className="wick-unlit" x1="32" y1="25" x2="32" y2="30" stroke="#6e94ad" strokeWidth="1.6" strokeLinecap="round"/>

            <rect className="candle-shell" x="21" y="30" width="22" height="29" rx="5" fill="#10354f" stroke="#20cee5" strokeWidth="1.5"/>
            <g className="candle-icon" transform="translate(26 38) scale(.5)" fill="none" stroke="#20cee5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 11h18"/></g>
            <path d="M 16 59 L 48 59 L 44 65 L 20 65 Z" fill="#1a4a68" stroke="#327091"/>
          </svg>
<span className="lbl-slot tint-btn">Agenda <i aria-hidden="true">›</i></span>
</button>
      <div className="cta-zone">
        <button ref={recommendationGuideRef} type="button" className={`rec-btn${recommendationLoading ? ' is-loading' : ''}`} onClick={startRecommendation} disabled={!preparation.enabled || recommendationLoading} aria-describedby="ctaSub" aria-busy={recommendationLoading}>
          <span className="orb-wrap" aria-hidden="true">
            <span className="orb-ring-2" />
            <span className="orb-ring" />
            <span className="orb-core">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6M9 21h6M8 14a7 7 0 1 1 8 0l-1 2H9Z" /></svg>
            </span>
          </span>
          <span className="orb-lbl">
            <span className="lbl-main">Recomendar semestre</span>
            <small className="lbl-sub" id="ctaSub" role="status">{recommendationLoading ? 'Analisando seu semestre...' : preparation.enabled ? 'Toque para iniciar' : preparation.subtitle}</small>
          </span>
        </button>
      </div>
    </section>
  )
}
