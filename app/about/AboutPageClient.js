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
import { Login, ArrowForward } from '@mui/icons-material';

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
        title="About Us - Personalized Mental Health Care"
        description="Serenitì by LuKaria offers personalized virtual mental health care across Jamaica—compassionate support for mood, anxiety, and related concerns."
        keywords="Dr. Kadria Fairclough, mental health Jamaica, personalized mental health, virtual mental health Jamaica, depression anxiety care Jamaica, telehealth Jamaica"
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
            Serenitì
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
            About Serenitì by LuKaria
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
                <Tab label="Why Serenitì" />
                <Tab label="Meet our Founder" />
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
                <Tab label="Why Serenitì" />
                <Tab label="Meet our Founder" />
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
                    Why Serenitì
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                    Founded by Dr. Kadria Fairclough, Serenitì by LuKaria was born from a simple belief:
                    caring for your mental health should feel as natural as caring for any other aspect of
                    your health.
                  </Typography>
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                    We&apos;re here to help remove the stigma and inconvenience that too often stand between
                    Jamaicans and the support they need, offering access to compassionate care without
                    judgement.
                  </Typography>
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                    Dr. Fairclough and the Serenitì team believe in caring for the whole person,
                    recognising the connection between mental, emotional and physical wellbeing. Whether
                    you&apos;re navigating a difficult season or making your wellbeing a priority, you deserve
                    to feel heard, respected and supported.
                  </Typography>
                </Box>
              )}

              {activeTab === 1 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Meet our Founder
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Box
                    sx={{
                      display: 'flex',
                      gap: 3,
                      flexDirection: { xs: 'column', md: 'row' },
                      alignItems: { xs: 'center', md: 'flex-start' },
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
                        flexShrink: 0,
                      }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                        Dr. Kadria Fairclough is a licensed Jamaican physician, mother, and advocate for
                        mental wellbeing who understands the challenges many people face with depression,
                        anxiety, and related concerns. Born and raised right here in Jamaica, she has seen
                        how untreated mental health conditions affect not only her patients, but families
                        and communities across the island.
                      </Typography>
                      <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                        Family has always been at the centre of Dr. Fairclough&apos;s life. As a mother to a
                        son, she understands the importance of being well enough, both emotionally and
                        mentally, to fully participate in life&apos;s most meaningful moments. She does not
                        take her role for granted and is passionate about helping others find stability and
                        hope so they can enjoy more quality time with the people they love.
                      </Typography>
                      <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                        This commitment to compassionate care inspired Dr. Fairclough to establish Serenitì
                        by LuKaria, a personalized virtual mental health practice dedicated to supporting
                        patients with a variety of mental health concerns, and suicide prevention education.
                        Her goal extends beyond symptom relief; she is committed to helping people rebuild
                        confidence, strengthen coping skills, and reconnect with the lives they want to live.
                      </Typography>
                      <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                        Dr. Fairclough believes that every patient deserves compassionate, individualized
                        care free from judgment or stigma. She is deeply committed to patient education and
                        informed decision-making, empowering people with the knowledge and support they need
                        for lasting mental wellbeing.
                      </Typography>
                      <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                        Through Serenitì by LuKaria, Dr. Fairclough hopes to help Jamaicans access
                        confidential mental health support and create a future where they can live fuller,
                        healthier, and more fulfilling lives with their families.
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              )}

              {activeTab === 2 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    MISSION
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                  Serenitì by LuKaria is an initiative of LuKaria Professional Group Ltd. with a mission to make comprehensive, compassionate mental health care easier to access in Jamaica. We believe mental health is an essential part of overall health. We aim to remove the stigma and make seeking support a routine part of caring for yourself, with care that respects your privacy, fits into everyday life, and welcomes you without judgement.  
                  </Typography>
                </Box>
              )}

              {activeTab === 3 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Our Vision
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8 }}>
                  Our vision is a Jamaica where everyone can reach out for mental health support and feel heard, understood, and cared for. When life feels overwhelming or mental health challenges affect work, relationships, or daily life, no one should have to navigate it alone. At Serenitì by LuKaria, we envision physician-guided virtual care that is easy to access from wherever you are in Jamaica, shaped around your needs, and delivered with warmth and without judgement.
                  </Typography>
                </Box>
              )}

              {activeTab === 4 && (
                <Box>
                  <Typography variant="h4" gutterBottom sx={{ color: '#5B9BB5', fontWeight: '600' }}>
                    Our Approach
                  </Typography>
                  <Divider sx={{ mb: 3, borderColor: '#5B9BB5' }} />
                  <Typography variant="body1" sx={{ color: '#5B9BB5', lineHeight: 1.8, mb: 2 }}>
                  We believe caring for your mental health should feel as natural as reaching out for help with any other health concern. At Serenitì by LuKaria, we start by listening. We take the time to understand what you’ve been experiencing, how it’s affecting your day-to-day life, and what matters most to you. From there, we work with you to find a way forward that feels right for you.
Through physician-guided virtual care, we make it easier to get support from wherever you are in Jamaica. You can come as you are, ask questions, and talk openly about what’s on your mind. We’ll meet you with warmth, respect, and care, without judgement.
                
                  </Typography>
                </Box>
              )}

              {activeTab === 5 && (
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
                    At Serenitì by LuKaria, we're not just treating symptoms—we're helping you reclaim your wellbeing, your confidence, and your future.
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

