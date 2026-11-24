'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useUser } from '@auth0/nextjs-auth0/client';
import Script from 'next/script';
import SEO from '../../components/SEO';
import PublicTopMenu from '../../components/PublicTopMenu';
import {
  Container,
  Typography,
  Box,
  Card,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Tabs,
  Tab,
} from '@mui/material';
import { ExpandMore, Login } from '@mui/icons-material';

const accordionSx = {
  backgroundColor: '#5B9BB5',
  color: 'white',
  '&:before': { display: 'none' },
  '&.Mui-expanded': { margin: '0' },
};

const summarySx = {
  backgroundColor: '#5B9BB5',
  color: 'white',
  '&:hover': { backgroundColor: '#3D7A94' },
};

export default function FaqPageClient() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const [expandedPanel, setExpandedPanel] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/faq', { cache: 'no-store' });
        const data = await res.json();
        if (!cancelled) setContent(data.content || null);
      } catch {
        if (!cancelled) setContent(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!content?.tabs?.length) return;
    const topic = (
      searchParams.get('topic') ||
      searchParams.get('glp') ||
      ''
    ).toLowerCase();
    if (!topic) return;
    const idx = content.tabs.findIndex((tab) => {
      const aliases = tab.topicAliases || tab.glpAliases || [];
      return aliases.some((a) => a === topic);
    });
    if (idx >= 0) setActiveTab(idx);
  }, [searchParams, content]);

  const handleAccordionChange = (panel) => (_event, isExpanded) => {
    setExpandedPanel(isExpanded ? panel : false);
  };

  const handleTabChange = (_event, newValue) => {
    setActiveTab(newValue);
    setExpandedPanel(false);
  };

  const tabs = content?.tabs || [];
  const active = tabs[activeTab] || null;

  return (
    <>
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
        title={
          content?.seoTitle ||
          'Mental Health FAQ Jamaica — Common Questions'
        }
        description={
          content?.seoDescription ||
          'Answers to common questions about virtual mental health care in Jamaica—consultations, depression, anxiety, and how Serenitì by LuKaria supports patients.'
        }
        keywords="mental health FAQ Jamaica, depression anxiety questions, virtual mental health FAQ, personalized care FAQ, Dr. Kadria Fairclough"
        canonical="https://www.lukariagroup.com/faq"
      />
      <PublicTopMenu currentPath="/faq" />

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
          borderBottom: '1px solid rgba(91, 155, 181, 0.2)',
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
              display: { xs: 'none', sm: 'block' },
            }}
          />
          <Typography variant="h5" component="span" className="Serenity_logo">
            Serenitì
          </Typography>
          <Typography variant="body1" component="span" className="serenity_post_script">
            by LuKaria
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          {!user && (
            <Box
              onClick={() => {
                window.location.href = '/api/auth/login';
              }}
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
                },
              }}
            >
              <Login sx={{ fontSize: 20 }} />
              <Box>Sign-up/Login</Box>
            </Box>
          )}
        </Box>
      </Box>

      <Box sx={{ backgroundColor: '#FFFFFF', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg" sx={{ mt: 16, mb: 4 }}>
          <Card sx={{ backgroundColor: '#ffffff', p: 4 }}>
            <Typography
              variant="h3"
              component="h1"
              gutterBottom
              textAlign="center"
              color="primary"
              sx={{
                fontSize: { xs: '1.5rem', sm: '2.5rem' },
                fontWeight: 600,
                mb: 2,
                color: '#5B9BB5',
              }}
            >
              {content?.pageTitle || 'Frequently Asked Questions'}
            </Typography>

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 6 }}>
                <CircularProgress sx={{ color: '#5B9BB5' }} />
              </Box>
            ) : (
              <>
                <Typography
                  variant="body1"
                  component="div"
                  sx={{
                    color: '#2C3E50',
                    lineHeight: 1.75,
                    mb: 4,
                    maxWidth: 900,
                    mx: 'auto',
                    textAlign: 'left',
                  }}
                >
                  {(content?.introParagraphs || []).map((p, idx) => (
                    <Typography
                      key={`intro-${idx}`}
                      component="p"
                      variant="body1"
                      sx={{ color: '#2C3E50', mb: 2 }}
                    >
                      {p}
                    </Typography>
                  ))}
                  {content?.note ? (
                    <Typography
                      component="p"
                      variant="body1"
                      sx={{
                        color: '#2C3E50',
                        fontWeight: 700,
                        mb: 0,
                      }}
                    >
                      {content.note}
                    </Typography>
                  ) : null}
                </Typography>

                {tabs.length > 0 && (
                  <Box sx={{ maxWidth: 800, mx: 'auto', mb: 4 }}>
                    <Tabs
                      value={Math.min(activeTab, tabs.length - 1)}
                      onChange={handleTabChange}
                      variant="scrollable"
                      scrollButtons="auto"
                      allowScrollButtonsMobile
                      sx={{
                        '& .MuiTabs-flexContainer': {
                          justifyContent: { sm: 'center' },
                        },
                        '& .MuiTabs-indicator': {
                          backgroundColor: '#5B9BB5',
                        },
                        '& .MuiTab-root': {
                          color: '#5B9BB5',
                          fontWeight: 600,
                          '&.Mui-selected': {
                            color: '#5B9BB5',
                          },
                        },
                      }}
                    >
                      {tabs.map((tab) => (
                        <Tab key={tab.id} label={tab.label} sx={{ textTransform: 'none' }} />
                      ))}
                    </Tabs>
                  </Box>
                )}

                <Box sx={{ maxWidth: 800, mx: 'auto' }}>
                  {active?.items?.map((item) => (
                    <Accordion
                      key={item.id}
                      expanded={expandedPanel === item.id}
                      onChange={handleAccordionChange(item.id)}
                      sx={accordionSx}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMore sx={{ color: '#ffffff' }} />}
                        aria-controls={`${item.id}-content`}
                        id={`${item.id}-header`}
                        sx={summarySx}
                      >
                        <Typography variant="h6" sx={{ fontWeight: 600, color: '#ffffff' }}>
                          {item.question}
                        </Typography>
                      </AccordionSummary>
                      <AccordionDetails sx={{ backgroundColor: '#5B9BB5', color: 'white' }}>
                        {String(item.answer || '')
                          .split(/\n\s*\n/)
                          .map((para) => para.trim())
                          .filter(Boolean)
                          .map((para, i) => (
                            <Typography
                              key={`${item.id}-p-${i}`}
                              variant="body1"
                              sx={{
                                lineHeight: 1.6,
                                color: 'white',
                                mt: i === 0 ? 0 : 2,
                                fontWeight:
                                  i ===
                                    String(item.answer || '')
                                      .split(/\n\s*\n/)
                                      .filter((p) => p.trim()).length -
                                      1 &&
                                  /serious side effects/i.test(para)
                                    ? 600
                                    : 400,
                              }}
                            >
                              {para}
                            </Typography>
                          ))}
                      </AccordionDetails>
                    </Accordion>
                  ))}

                  {active?.footerNote ? (
                    <Box sx={{ mt: 3, p: 2, backgroundColor: '#EBF4F8', borderRadius: 1 }}>
                      <Typography
                        variant="body1"
                        sx={{ color: '#5B9BB5', fontWeight: 600, textAlign: 'center' }}
                      >
                        {active.footerNote}
                      </Typography>
                    </Box>
                  ) : null}
                </Box>
              </>
            )}
          </Card>
        </Container>
      </Box>
    </>
  );
}
