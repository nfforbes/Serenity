'use client';

import Link from 'next/link';
import { useUser } from '@auth0/nextjs-auth0/client';
import { useState } from 'react';
import Script from 'next/script';
import SEO from '../../components/SEO';
import PublicTopMenu from '../../components/PublicTopMenu';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Divider,
  Tabs,
  Tab,
  Button,
} from '@mui/material';
import { Login, Instagram, LinkedIn, Facebook, ArrowForward } from '@mui/icons-material';

const RICHIE_B_AUDIO_BASE = 'Audio from kadria';
const RICHIE_B_AUDIO_MP3 = `/media/${encodeURIComponent(`${RICHIE_B_AUDIO_BASE}.mp3`)}`;
const RICHIE_B_AUDIO_OGA = `/media/${encodeURIComponent(`${RICHIE_B_AUDIO_BASE}.oga`)}`;

export default function AboutPageClient() {
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <>
      {/* Google Analytics */}
      {process.env.NEXT_PUBLIC_GA_ID && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', {
                  page_path: window.location.pathname,
                });
              `,
            }}
          />
        </>
      )}
      <SEO
        title="About Us - Doctor-Guided Mental Health Care"
        description="Meet Dr. Kadria Fairclough. Serenity by LuKaria offers physician-guided virtual mental health care across Jamaica—compassionate support for mood, anxiety, and related concerns."
        keywords="Dr. Kadria Fairclough, mental health Jamaica, doctor-guided mental health, virtual mental health Jamaica, depression anxiety care Jamaica, telehealth Jamaica"
        canonical="https://www.lukariagroup.com/about"
      />
      <PublicTopMenu currentPath="/about" />

      {/* Top Navigation Bar */}
      <Box
        sx={{
          position: 'fixed',
          top: 48,
          left: 0,
          right: 0,
          height: 64,
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          zIndex: 1000,
          borderBottom: '1px solid rgba(91, 155, 181, 0.2)'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            component="img"
            src="/images/Lukaria_logo_small.webp"
            alt="Lukaria Logo"
            width={48}
            height={48}
            sx={{
              width: 48,
              height: 48,
              objectFit: 'contain',
              display: { xs: 'none', sm: 'block' }
            }}
          />
          <Typography variant="h5" component="span" className="Serenity_logo">
            Serenity
          </Typography>
          <Typography variant="body1" component="span" className="serenity_post_script">
            by LuKaria
          </Typography>
        </Box>

        {/* Login Button on the right */}
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {!user && (
            <Box
              onClick={() => window.location.href = '/api/auth/login'}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                backgroundColor: '#5B9BB5',
                color: '#ffffff',
                borderRadius: 1,
                cursor: 'pointer',
                textTransform: 'none',
                minWidth: { xs: 'auto', sm: '64px' },
                '&:hover': {
                  backgroundColor: '#3D7A94',
                }
              }}
            >
              <Login sx={{ fontSize: 20 }} />
              <Box>
                Sign-up/Login
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Main Content */}
      <Container maxWidth="lg" sx={{ mt: 18, mb: 6 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography component="h1" variant="h3" gutterBottom sx={{ color: '#5B9BB5', fontFamily: 'sans-serif' }}>
            About Serenity by LuKaria
          </Typography>
          <Button
            component={Link}
            href="/about/doctors"
            endIcon={<ArrowForward />}
            sx={{ textTransform: 'none', color: '#3D7A94', fontWeight: 600 }}
          >
            Our Doctors
          </Button>
        </Box>

        <Grid container spacing={3}>
          {/* Tabs - Desktop (Left Side) */}
          <Grid item xs={12} md={3} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Paper elevation={2} sx={{ backgroundColor: '#F5FAFC', position: 'sticky', top: 120, height: 'fit-content' }}>
              <Tabs
                orientation="vertical"
                value={activeTab}
                onChange={handleTabChange}
                sx={{
                  minHeight: 'auto',
                  '& .MuiTab-root': {
                    color: '#5B9BB5',
                    alignItems: 'flex-start',
                    textAlign: 'left',
                    py: 2,
                    px: 2,
                    minHeight: 'auto',
                    '&.Mui-selected': {
                      color: '#3D7A94',
                      backgroundColor: '#EBF4F8',
                    },
                  },
                  '& .MuiTabs-indicator': {
                    backgroundColor: '#5B9BB5',
                    width: 3,
                  },
                }}
              >
                <Tab label="Meet Dr. Kadria Fairclough" />
                <Tab label="MISSION" />
                <Tab label="Our Vision" />
                <Tab label="Our Approach" />
                <Tab label="Why Choose Us?" />
              </Tabs>
            </Paper>
          </Grid>

          {/* Tabs - Mobile (Top) */}
          <Grid item xs={12} sx={{ display: { xs: 'block', md: 'none' } }}>
            <Paper elevation={2} sx={{ backgroundColor: '#F5FAFC' }}>
              <Tabs
                value={activeTab}
                onChange={handleTabChange}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    color: '#5B9BB5',
                    '&.Mui-selected': {
                      color: '#3D7A94',
                    },
                  },
                  '& .MuiTabs-indicator': {
                    backgroundColor: '#5B9BB5',
                  },
                }}
              >
                <Tab label="Meet Dr. Kadria" />
                <Tab label="MISSION" />
                <Tab label="Our Vision" />
                <Tab label="Our Approach" />
                <Tab label="Why Choose Us?" />
              </Tabs>
            </Paper>
          </Grid>

          {/* Tab Content */}
          <Grid item xs={12} md={9}>
            <Paper elevation={2} sx={{ p: 4, backgroundColor: '#F5FAFC', minHeight: 400 }}>
              {activeTab === 0 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Meet Dr. Kadria Fairclough
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Box sx={{ display: 'flex', gap: 3, flexDirection: { xs: 'column', md: 'row' }, alignItems: { xs: 'center', md: 'flex-start' } }}>
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1.5,
                        width: { xs: '100%', md: 280 },
                        maxWidth: 280,
                        flexShrink: 0,
                      }}
                    >
                      <Box
                        component="img"
                        src="/images/Kadria turtle neck.webp"
                        alt="Dr. Kadria Fairclough"
                        width={250}
                        height={250}
                        sx={{
                          width: { xs: '100%', md: 250 },
                          maxWidth: 250,
                          height: 'auto',
                          borderRadius: 2,
                          objectFit: 'cover',
                        }}
                      />
                      <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.95, textAlign: 'center', lineHeight: 1.5, px: 0.5 }}>
                        Follow Dr. Fairclough on social media, and listen or watch selected interviews and appearances below.
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'center' }}>
                        <Box
                          component="a"
                          href="https://www.instagram.com/thekadriafairclough"
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Dr. Kadria Fairclough Instagram profile"
                          sx={{ color: '#5B9BB5', display: 'inline-flex', '&:hover': { color: '#3D7A94' } }}
                        >
                          <Instagram />
                        </Box>
                        <Box
                          component="a"
                          href="https://jm.linkedin.com/in/kadria-fairclough-stone"
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Dr. Kadria Fairclough LinkedIn profile"
                          sx={{ color: '#5B9BB5', display: 'inline-flex', '&:hover': { color: '#3D7A94' } }}
                        >
                          <LinkedIn />
                        </Box>
                      </Box>
                      <Box sx={{ width: '100%', mt: 0.5 }}>
                        <Typography variant="caption" component="p" sx={{ color: '#5B9BB5', mb: 1, lineHeight: 1.5, textAlign: 'center' }}>
                          Hear Dr. Fairclough on the Richie B Morning Show (December 20, 2024).
                        </Typography>
                        <Box
                          component="audio"
                          controls
                          preload="none"
                          controlsList="nodownload"
                          sx={{ width: '100%', maxWidth: '100%' }}
                        >
                          <source src={RICHIE_B_AUDIO_OGA} type="audio/ogg" />
                          <source src={RICHIE_B_AUDIO_MP3} type="audio/mpeg" />
                        </Box>
                      </Box>
                      <Box
                        component="a"
                        href="https://www.facebook.com/reel/572700465770089"
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 1,
                          color: '#5B9BB5',
                          textDecoration: 'none',
                          typography: 'caption',
                          textAlign: 'left',
                          lineHeight: 1.5,
                          '&:hover': { color: '#3D7A94', textDecoration: 'underline' },
                        }}
                        aria-label="Watch Dr. Fairclough speaking for Massy Pharmaceuticals Jamaica on Facebook"
                      >
                        <Facebook sx={{ fontSize: 22, flexShrink: 0 }} />
                        <span>Video: Dr. Fairclough speaking for Massy Pharmaceuticals Jamaica (Facebook).</span>
                      </Box>
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                         Dr. Kadria Fairclough is a Jamaican physician, mother, and advocate for mental wellbeing who understands firsthand the challenges many people face with depression, anxiety, and related concerns. Born and raised right here in Jamaica, she has seen how untreated mental health conditions affect not only her patients, but families and communities across the island.
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                         Family has always been at the centre of Dr. Fairclough's life. As a mother to a son, she understands the importance of being well enough—emotionally and mentally—to fully participate in life's most meaningful moments. She does not take that role for granted and is passionate about helping others find stability and hope so they can enjoy more quality time with the people they love.
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                         This commitment to compassionate care inspired Dr. Fairclough to establish Serenity by LuKaria, a physician-guided virtual mental health practice dedicated to supporting patients with depression, anxiety, bipolar disorder, schizophrenia-related concerns, and suicide prevention education. Her goal extends beyond symptom relief; she is committed to helping people rebuild confidence, strengthen coping skills, and reconnect with the lives they want to live.
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                         Dr. Fairclough believes that every patient deserves compassionate, individualized care free from judgment or stigma. She is deeply committed to patient education and informed decision-making, empowering people with the knowledge and support they need for lasting mental wellbeing. If you or someone you love is in immediate danger, call Jamaica's emergency services at 119.
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                         With years of Canadian telehealth experience and credentials including MBBS and LMCC, Dr. Fairclough provides Jamaica-focused virtual mental health care through physician-guided treatment plans and ongoing support tailored to each patient's unique needs and goals.
                       </Typography>
                       <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                         Through Serenity by LuKaria, Dr. Fairclough is helping Jamaicans access confidential mental health support and create a future where they can live fuller, healthier, and more fulfilling lives with their families.
                       </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ mt: 4 }}>
                    <Typography variant="h5" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                      Qualifications
                    </Typography>
                    <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, justifyContent: 'center' }}>

                      {/* 1 — MBBS, UWI (tallest — portrait) */}
                      <Box sx={{ flex: '1 1 180px', maxWidth: 240, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src="/images/WhatsApp Image 2026-06-08 at 11.30.35 AM (3).webp"
                          alt="MBBS, Bachelor of Medicine and Bachelor of Surgery — University of the West Indies"
                          sx={{ width: '100%', height: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                        />
                        <Typography variant="caption" sx={{ color: '#5B9BB5', mt: 1, textAlign: 'center', fontWeight: 600 }}>
                          MBBS — Bachelor of Medicine &amp; Surgery
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7, textAlign: 'center' }}>
                          University of the West Indies
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.55, textAlign: 'center' }}>
                          Issued: July 2007
                        </Typography>
                      </Box>

                      {/* 2 — Medical Council of Jamaica Annual Practising Certificate */}
                      <Box sx={{ flex: '1 1 180px', maxWidth: 240, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src="/images/WhatsApp Image 2026-06-08 at 11.30.35 AM (2).webp"
                          alt="Medical Council of Jamaica — Annual Practising Certificate 2026"
                          sx={{ width: '100%', height: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                        />
                        <Typography variant="caption" sx={{ color: '#5B9BB5', mt: 1, textAlign: 'center', fontWeight: 600 }}>
                          Annual Practising Certificate
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7, textAlign: 'center' }}>
                          Medical Council of Jamaica
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.55, textAlign: 'center' }}>
                          Valid: Jan 2026 – Dec 2026
                        </Typography>
                      </Box>

                      {/* 3 — Metabolic Health Essentials Certificate (Vively) */}
                      <Box sx={{ flex: '1 1 180px', maxWidth: 240, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src="/images/Metabolic Health certificate.webp"
                          alt="Metabolic Health Essentials Course — Vively Health, 2024"
                          sx={{ width: '100%', height: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                        />
                        <Typography variant="caption" sx={{ color: '#5B9BB5', mt: 1, textAlign: 'center', fontWeight: 600 }}>
                          Metabolic Health Essentials
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7, textAlign: 'center' }}>
                          Vively Health (12-hour course)
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.55, textAlign: 'center' }}>
                          Issued: 2024
                        </Typography>
                      </Box>

                      {/* 4 — LMCC, Medical Council of Canada (landscape) */}
                      <Box sx={{ flex: '1 1 260px', maxWidth: 340, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src="/images/WhatsApp Image 2026-06-08 at 11.30.35 AM (1).webp"
                          alt="LMCC — Licentiate of the Medical Council of Canada, 2022"
                          sx={{ width: '100%', height: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                        />
                        <Typography variant="caption" sx={{ color: '#5B9BB5', mt: 1, textAlign: 'center', fontWeight: 600 }}>
                          LMCC — Licentiate of the Medical Council of Canada
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7, textAlign: 'center' }}>
                          Medical Council of Canada
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.55, textAlign: 'center' }}>
                          Issued: February 2022
                        </Typography>
                      </Box>

                      {/* 5 — Derma Institute Botox & Filler (landscape) */}
                      <Box sx={{ flex: '1 1 260px', maxWidth: 340, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box
                          component="img"
                          src="/images/WhatsApp Image 2026-06-08 at 11.30.35 AM.webp"
                          alt="Combined Foundation & Advanced Botox and Dermal Filler Course — Derma Institute, 2025"
                          sx={{ width: '100%', height: 'auto', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                        />
                        <Typography variant="caption" sx={{ color: '#5B9BB5', mt: 1, textAlign: 'center', fontWeight: 600 }}>
                          Foundation &amp; Advanced Botox &amp; Dermal Filler
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.7, textAlign: 'center' }}>
                          Derma Institute — 24 CPD Points
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#5B9BB5', opacity: 0.55, textAlign: 'center' }}>
                          Issued: 20 July 2025
                        </Typography>
                      </Box>

                    </Box>
                  </Box>
                </Box>
              )}

              {activeTab === 1 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    MISSION
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                    Serenity by LuKaria is a modern, virtual mental health clinic dedicated to helping you feel steadier, safer, and more like yourself. We offer physician-guided care for depression, anxiety, bipolar disorder, schizophrenia-related concerns, and suicide prevention education—delivered through a convenient, confidential online platform so you can seek support on your terms.
                  </Typography>
                </Box>
              )}

              {activeTab === 2 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Our Vision
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                    At Serenity by LuKaria, we believe that everyone deserves the opportunity to live with greater peace of mind. Mental health challenges can affect relationships, work, and everyday wellbeing—and no one should face them alone. Our vision is to make compassionate, physician-guided virtual mental health care simple, personalized, and accessible across Jamaica—no matter where you are.
                  </Typography>
                </Box>
              )}

              {activeTab === 3 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Our Approach
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                    We combine evidence-based medicine with telehealth technology to deliver mental health care that fits into your life. Our team creates individualized plans for mood, anxiety, and related concerns—with education, medication when appropriate, and ongoing support every step of the way. In a crisis, please contact emergency services at 119.
                  </Typography>
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                    Our virtual model removes the barriers of traditional healthcare, offering you:
                  </Typography>
                  <Typography variant="body1" component="div" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                    <ul>
                      <li>Convenient online consultations</li>
                      <li>Personalized treatment plans</li>
                      <li>Continuous physician support and follow-up</li>
                      <li>Discreet, home-based care</li>
                    </ul>
                  </Typography>
                </Box>
              )}

              {activeTab === 4 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Why Choose Us?
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" component="div" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 3 }}>
                    <ul>
                      <li>Science-first, patient-centered mental health care</li>
                      <li>Support for depression, anxiety, bipolar disorder, and schizophrenia-related concerns</li>
                      <li>Fully virtual, no waiting rooms or long commutes</li>
                      <li>Care from a physician who understands the challenges of seeking mental health support</li>
                    </ul>
                  </Typography>
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, fontStyle: 'italic' }}>
                    At Serenity by LuKaria, we're not just treating symptoms—we're helping you reclaim your wellbeing, your confidence, and your future.
                  </Typography>
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}

