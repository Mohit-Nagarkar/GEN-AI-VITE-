import React, { useState, useRef } from 'react';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent
} from '@mui/lab';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Chip,
  Card,
  CardContent,
  Grid,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  RadioGroup,
  FormControlLabel,
  Radio
} from '@mui/material';
import {
  Lightbulb as LightbulbIcon,
  School as SchoolIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckCircleIcon,
  Psychology as PsychologyIcon,
  Download as DownloadIcon,
  PictureAsPdf as PdfIcon,
  Description as TextIcon,
  Schedule as ScheduleIcon
} from '@mui/icons-material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Create a custom theme
const theme = createTheme({
  palette: {
    primary: {
      main: '#3a7bd5',
    },
    secondary: {
      main: '#00d2ff',
    },
    background: {
      default: '#f5f7fa',
    },
  },
  typography: {
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
});

const DishaGenRoadmap = () => {
  const [currentStep, setCurrentStep] = useState('topic-input');
  const [topic, setTopic] = useState('');
  const [quizData, setQuizData] = useState([]);
  const [userAnswers, setUserAnswers] = useState({});
  const [score, setScore] = useState(0);
  const [weakConcepts, setWeakConcepts] = useState([]);
  const [roadmap, setRoadmap] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [timelineDuration, setTimelineDuration] = useState(6);
  const [timelineUnit, setTimelineUnit] = useState('weeks');
  const [downloadAnchorEl, setDownloadAnchorEl] = useState(null);
  const roadmapRef = useRef();

  const API_KEY = 'AIzaSyBRNWHx0CzbM2t58pdVsxpq0lkTZdHfZxM';
  const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

  const generateQuiz = async (topic) => {
    setIsLoading(true);
    setError('');
    
    try {
      const prompt = `Generate a 5-question multiple-choice quiz about ${topic}. 
      For each question, provide:
      1. The question text
      2. Four options (a, b, c, d)
      3. The correct answer (a, b, c, or d)
      4. A concept tag that represents the knowledge area
      
      Format the response as a JSON array like this:
      [
        {
          "id": 1,
          "question": "Question text?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": 0,
          "conceptTag": "Concept Name"
        }
      ]`;
      
      const response = await fetch(`${GEMINI_API_URL}?key=${API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      
      const data = await response.json();
      const textResponse = data.candidates[0].content.parts[0].text;
      
      // Extract JSON from the response (Gemini might add some text around the JSON)
      const jsonMatch = textResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error('Could not parse quiz data from API response');
      }
      
      const quiz = JSON.parse(jsonMatch[0]);
      
      // Ensure each question has a proper ID
      const quizWithIds = quiz.map((q, index) => ({
        ...q,
        id: q.id || index + 1 // Use provided ID or generate one
      }));
      
      setQuizData(quizWithIds);
      setUserAnswers({}); // Reset previous answers
      setCurrentStep('quiz');
    } catch (err) {
      console.error('Error generating quiz:', err);
      setError('Failed to generate quiz. Using sample data instead.');
      // Fallback to sample data
      setTimeout(() => {
        setQuizData(sampleQuiz['Python']);
        setUserAnswers({}); // Reset previous answers
        setCurrentStep('quiz');
      }, 1500);
    } finally {
      setIsLoading(false);
    }
  };

  const parseTimeline = (duration, unit) => {
    let steps;
    let stepUnit;
    
    switch(unit) {
      case 'days':
        steps = duration;
        stepUnit = 'day';
        break;
      case 'weeks':
        steps = duration;
        stepUnit = 'week';
        break;
      case 'months':
        steps = duration;
        stepUnit = 'month';
        break;
      case 'years':
        steps = duration * 12; // Convert years to months for steps
        stepUnit = 'month';
        break;
      default:
        steps = 6;
        stepUnit = 'week';
    }
    
    return { steps, unit: stepUnit, duration, inputUnit: unit };
  };

  const generateRoadmap = async (topic, score, weakConcepts) => {
    setIsLoading(true);
    setError('');
    
    try {
      // Determine roadmap level based on score
      let roadmapLevel;
      if (score <= quizData.length * 0.3) {
        roadmapLevel = "Foundational";
      } else if (score <= quizData.length * 0.7) {
        roadmapLevel = "Intermediate";
      } else {
        roadmapLevel = "Advanced";
      }
      
      const timeline = parseTimeline(timelineDuration, timelineUnit);
      
      const prompt = `You are an AI learning roadmap generator for the platform "DishaGen".  
      Your task is to create a structured learning roadmap based on:

      - *Topic*: "${topic}"
      - *User Score*: ${score} out of ${quizData.length}
      - *Weak Areas*: ${weakConcepts.join(', ') || 'None'}
      - *Timeline*: ${timelineDuration} ${timelineUnit}

      ### Instructions:

      1. *Timeline Handling*
        - Create exactly ${timeline.steps} steps for the roadmap
        - Use "${timeline.unit}" as the time unit for each step
        - Adjust the pace and depth based on the timeline duration

      2. *Roadmap Structure*
        Each step must include:
        - "${timeline.unit}": the step number (1, 2, 3, etc.)
        - "title": short focus area
        - "description": detailed guidance for that step
        - "concepts": 3–5 key concepts
        - "resources": at least 2 valid, clickable links (official docs, tutorials, videos, GitHub repos, etc.)
        - "milestone": clear, measurable achievement for that step

      3. *Content Guidelines*
        - Prioritize weak areas from the quiz: ${weakConcepts.join(', ')}
        - Provide diverse resources (docs, articles, videos)
        - Keep descriptions progressive: start with basics → build complexity → end with projects/practice
        - Ensure milestones reflect real progress (e.g., "Build a CRUT app", "Implement a sorting algorithm")
        - Adjust the depth and pace based on the timeline (shorter timelines = more intensive, longer timelines = more comprehensive)

      4. *Output Format*
        - Return only a *JSON array* with the steps
        - Do *not* add explanations or text outside JSON

      ### Output Example:

      For ${timelineDuration} ${timelineUnit}:
      [
        {
          "${timeline.unit}": 1,
          "title": "Getting Started with ${topic}",
          "description": "Learn the basics...",
          "concepts": ["Concept A", "Concept B"],
          "resources": [
            "https://docs.example.com",
            "https://youtube.com/example"
          ],
          "milestone": "Be able to write a basic program"
        },
        ...
      ]`;
      
      const response = await fetch(`${GEMINI_API_URL}?key=${API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }]
        })
      });
      
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      
      const data = await response.json();
      const textResponse = data.candidates[0].content.parts[0].text;
      
      // Extract JSON from the response
      const jsonMatch = textResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        throw new Error('Could not parse roadmap data from API response');
      }
      
      let roadmapSteps = JSON.parse(jsonMatch[0]);
      
      setRoadmap({
        topic,
        level: roadmapLevel,
        steps: roadmapSteps,
        weakConcepts,
        timeline
      });
      setCurrentStep('results');
    } catch (err) {
      console.error('Error generating roadmap:', err);
      setError('Failed to generate roadmap. Using sample roadmap instead.');
      // Fallback to sample roadmap
      setTimeout(() => {
        const timeline = parseTimeline(timelineDuration, timelineUnit);
        const roadmapData = sampleRoadmaps['Python']['Intermediate']
          .slice(0, Math.min(timeline.steps, 12))
          .map((step, index) => ({
            ...step,
            [timeline.unit]: index + 1
          }));
        
        setRoadmap({
          topic,
          level: "Intermediate",
          steps: roadmapData,
          weakConcepts,
          timeline
        });
        setCurrentStep('results');
      }, 1500);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTopicSubmit = (e) => {
    e.preventDefault();
    if (customTopic.trim()) {
      setTopic(customTopic);
      generateQuiz(customTopic);
    } else {
      setError('Please enter a topic');
    }
  };

  const handlePresetTopic = (presetTopic) => {
    setTopic(presetTopic);
    generateQuiz(presetTopic);
  };

  const handleAnswerSelect = (questionId, answerIndex) => {
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleQuizSubmit = () => {
    let correct = 0;
    const weakAreas = [];
    
    quizData.forEach(question => {
      if (userAnswers[question.id] === question.correctAnswer) {
        correct++;
      } else {
        weakAreas.push(question.conceptTag);
      }
    });
    
    setScore(correct);
    setWeakConcepts([...new Set(weakAreas)]);
    generateRoadmap(topic, correct, weakAreas);
  };

  const allQuestionsAnswered = () => {
    return quizData.length > 0 && 
           quizData.every(question => userAnswers[question.id] !== undefined);
  };

  const restartProcess = () => {
    setCurrentStep('topic-input');
    setTopic('');
    setCustomTopic('');
    setQuizData([]);
    setUserAnswers({});
    setScore(0);
    setWeakConcepts([]);
    setRoadmap(null);
    setError('');
    setTimelineDuration(6);
    setTimelineUnit('weeks');
  };

  // Download functionality
  const handleDownloadClick = (event) => {
    setDownloadAnchorEl(event.currentTarget);
  };

  const handleDownloadClose = () => {
    setDownloadAnchorEl(null);
  };

  const downloadAsPDF = () => {
    handleDownloadClose();
    
    const input = roadmapRef.current;
    
    html2canvas(input, {
      scale: 2,
      useCORS: true,
      logging: false
    }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      
      // Add more pages if the content is too long
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      
      pdf.save(`${topic}-Learning-Roadmap.pdf`);
    });
  };

  const downloadAsText = () => {
    handleDownloadClose();
    
    let textContent = `DishaGen+ Learning Roadmap for ${topic}\n`;
    textContent += `============================================\n\n`;
    textContent += `Skill Level: ${roadmap.level}\n`;
    textContent += `Score: ${score} out of ${quizData.length}\n`;
    textContent += `Timeline: ${timelineDuration} ${timelineUnit}\n\n`;
    
    if (weakConcepts.length > 0) {
      textContent += `Areas to focus on: ${weakConcepts.join(', ')}\n\n`;
    }
    
    textContent += `Roadmap:\n`;
    textContent += `----------------------------------------\n\n`;
    
    roadmap.steps.forEach((step) => {
      const timeUnit = roadmap.timeline.unit;
      textContent += `${timeUnit.charAt(0).toUpperCase() + timeUnit.slice(1)} ${step[timeUnit]}: ${step.title}\n`;
      textContent += `Description: ${step.description}\n`;
      
      if (step.concepts && step.concepts.length > 0) {
        textContent += `Key Concepts: ${step.concepts.join(', ')}\n`;
      }
      
      if (step.milestone) {
        textContent += `Milestone: ${step.milestone}\n`;
      }
      
      textContent += `\n`;
    });
    
    const blob = new Blob([textContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topic}-Learning-Roadmap.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Sample data as fallback
  const sampleQuiz = {
    "Python": [
      {
        id: 1,
        question: "Which keyword is used to define a function in Python?",
        options: ["function", "def", "define", "func"],
        correctAnswer: 1,
        conceptTag: "Functions"
      },
      {
        id: 2,
        question: "Which data type is mutable in Python?",
        options: ["tuple", "string", "list", "int"],
        correctAnswer: 2,
        conceptTag: "Data Types"
      }
    ]
  };

  const sampleRoadmaps = {
    "Python": {
      "Intermediate": [
        {
          title: "Object-Oriented Programming Fundamentals",
          description: "Learn the core principles of OOP including classes, objects, inheritance, and polymorphism.",
          concepts: ["Classes", "Objects", "Inheritance", "Polymorphism"],
          resources: ["Python OOP Tutorial", "Real Python OOP Guide"],
          milestone: "Create a simple class hierarchy with inheritance"
        },
        {
          title: "Error Handling and Exceptions",
          description: "Understand how to handle errors gracefully in Python using try-except blocks.",
          concepts: ["Try-Except", "Custom Exceptions", "Finally Block"],
          resources: ["Python Exceptions Tutorial", "Official Documentation"],
          milestone: "Implement robust error handling in a sample application"
        },
        {
          title: "Working with Libraries",
          description: "Learn to use popular Python libraries like NumPy and Pandas for data manipulation.",
          concepts: ["NumPy", "Pandas", "DataFrames", "Arrays"],
          resources: ["NumPy Tutorial", "Pandas Documentation"],
          milestone: "Perform data analysis on a sample dataset"
        },
        {
          title: "Data Visualization",
          description: "Create visualizations using Matplotlib and Seaborn to represent data effectively.",
          concepts: ["Matplotlib", "Seaborn", "Plotting", "Charts"],
          resources: ["Matplotlib Guide", "Seaborn Tutorial"],
          milestone: "Create a dashboard with multiple visualizations"
        },
        {
          title: "Web Frameworks Introduction",
          description: "Get introduced to web development with Flask or Django frameworks.",
          concepts: ["Flask", "Django", "Routes", "Templates"],
          resources: ["Flask Tutorial", "Django Documentation"],
          milestone: "Build a simple web application"
        },
        {
          title: "Final Project",
          description: "Apply all learned concepts to build a comprehensive project.",
          concepts: ["Integration", "Deployment", "Testing"],
          resources: ["Project Ideas", "Deployment Guide"],
          milestone: "Complete and deploy a full-stack application"
        }
      ]
    }
  };

  const getTimelineIcon = (index) => {
    const icons = [<LightbulbIcon />, <SchoolIcon />, <AssignmentIcon />, <CheckCircleIcon />, <PsychologyIcon />];
    return icons[index % icons.length];
  };

  const getTimelineColor = (index) => {
    const colors = ['primary', 'secondary', 'success', 'warning', 'info'];
    return colors[index % colors.length];
  };

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ backgroundColor: 'background.default', minHeight: '100vh', py: 4 }}>
        <Container maxWidth="lg">
          <Paper elevation={3} sx={{ p: { xs: 2, md: 4 }, borderRadius: 2 }}>
            <Box textAlign="center" mb={4}>
              <Typography variant="h4" color="primary" gutterBottom>
                DishaGen+ Roadmap Module
              </Typography>
              <Typography variant="subtitle1" color="text.secondary">
                Personalized learning paths based on your skill assessment and timeline
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {currentStep === 'topic-input' && (
              <Box>
                <Typography variant="h5" gutterBottom textAlign="center">
                  What would you like to learn?
                </Typography>
                <Typography variant="body1" textAlign="center" color="text.secondary" paragraph>
                  Enter any topic you want to master, and we'll create a personalized learning path for you
                </Typography>
                
                <Box component="form" onSubmit={handleTopicSubmit} sx={{ mb: 4 }}>
                  <Grid container spacing={2} alignItems="center" justifyContent="center">
                    <Grid item xs={12} md={8}>
                      <TextField
                        fullWidth
                        value={customTopic}
                        onChange={(e) => setCustomTopic(e.target.value)}
                        placeholder="Enter any topic (e.g., Machine Learning, Web Development, Digital Marketing)"
                        variant="outlined"
                        size="medium"
                      />
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Button 
                        type="submit" 
                        variant="contained" 
                        size="large" 
                        fullWidth
                        sx={{ height: '56px' }}
                      >
                        Generate Learning Path
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
                
                <Box sx={{ mb: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 2 }}>
                  <Box display="flex" alignItems="center" justifyContent="center" mb={2}>
                    <ScheduleIcon color="primary" sx={{ mr: 1 }} />
                    <Typography variant="h6">
                      Learning Timeline
                    </Typography>
                  </Box>
                  
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        label="Duration"
                        type="number"
                        value={timelineDuration}
                        onChange={(e) => setTimelineDuration(parseInt(e.target.value) || 1)}
                        inputProps={{ min: 1, max: 365 }}
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <FormControl fullWidth>
                        <InputLabel>Time Unit</InputLabel>
                        <Select
                          value={timelineUnit}
                          label="Time Unit"
                          onChange={(e) => setTimelineUnit(e.target.value)}
                        >
                          <MenuItem value="days">Days</MenuItem>
                          <MenuItem value="weeks">Weeks</MenuItem>
                          <MenuItem value="months">Months</MenuItem>
                          <MenuItem value="years">Years</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                  
                  <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 2 }}>
                    Selected: {timelineDuration} {timelineUnit}
                  </Typography>
                </Box>
                
                <Typography variant="h6" gutterBottom textAlign="center">
                  Or try one of these popular topics:
                </Typography>
                <Box display="flex" justifyContent="center" flexWrap="wrap" gap={1}>
                  {['Python', 'React Development', 'Data Science', 'Digital Marketing'].map((topic) => (
                    <Chip
                      key={topic}
                      label={topic}
                      onClick={() => handlePresetTopic(topic)}
                      variant="outlined"
                      clickable
                      sx={{ m: 0.5 }}
                    />
                  ))}
                </Box>
              </Box>
            )}

            {currentStep === 'quiz' && quizData.length > 0 && (
              <Box>
                <Typography variant="h5" gutterBottom textAlign="center">
                  Skill Assessment: {topic}
                </Typography>
                <Typography variant="body1" textAlign="center" color="text.secondary" paragraph>
                  Answer these questions to help us create your personalized roadmap
                </Typography>
                
                <Box sx={{ mb: 3 }}>
                  {quizData.map((question, index) => (
                    <Card key={question.id} sx={{ mb: 2 }}>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Question {index + 1}: {question.question}
                        </Typography>
                        <RadioGroup
                          name={`question_${question.id}`}
                          value={userAnswers[question.id] || ''}
                          onChange={(e) => handleAnswerSelect(question.id, parseInt(e.target.value))}
                        >
                          {question.options.map((option, optIndex) => (
                            <FormControlLabel
                              key={optIndex}
                              value={optIndex}
                              control={<Radio />}
                              label={option}
                            />
                          ))}
                        </RadioGroup>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
                
                <Box textAlign="center">
                  <Button 
                    onClick={handleQuizSubmit}
                    variant="contained"
                    size="large"
                    disabled={!allQuestionsAnswered()}
                  >
                    Submit Answers
                  </Button>
                  {!allQuestionsAnswered() && (
                    <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                      Please answer all questions before submitting.
                    </Typography>
                  )}
                </Box>
              </Box>
            )}

            {currentStep === 'results' && roadmap && (
              <Box ref={roadmapRef}>
                <Typography variant="h4" gutterBottom textAlign="center" color="primary">
                  Your Personalized Learning Roadmap for {topic}
                </Typography>
                
                <Card sx={{ mb: 4, backgroundColor: 'primary.light', color: 'white' }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Your Score: {score} out of {quizData.length}
                    </Typography>
                    <Typography variant="body1" gutterBottom>
                      Timeline: {timelineDuration} {timelineUnit}
                    </Typography>
                    {weakConcepts.length > 0 && (
                      <Box>
                        <Typography variant="subtitle1" gutterBottom>
                          Areas to focus on:
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={1}>
                          {weakConcepts.map((concept, index) => (
                            <Chip
                              key={index}
                              label={concept}
                              size="small"
                              sx={{ backgroundColor: 'white', color: 'primary.main' }}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}
                  </CardContent>
                </Card>
                
                <Typography variant="h5" gutterBottom>
                  Your {roadmap.level} Level Roadmap ({timelineDuration} {timelineUnit})
                </Typography>
                
                <Timeline position="alternate">
                  {roadmap.steps.map((step, index) => (
                    <TimelineItem key={index}>
                      <TimelineOppositeContent color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
                        {roadmap.timeline.unit.charAt(0).toUpperCase() + roadmap.timeline.unit.slice(1)} {step[roadmap.timeline.unit]}
                      </TimelineOppositeContent>
                      <TimelineSeparator>
                        <TimelineDot color={getTimelineColor(index)}>
                          {getTimelineIcon(index)}
                        </TimelineDot>
                        {index < roadmap.steps.length - 1 && <TimelineConnector />}
                      </TimelineSeparator>
                      <TimelineContent>
                        <Card sx={{ maxWidth: 500 }}>
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              {step.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" paragraph>
                              {step.description}
                            </Typography>
                            {step.concepts && step.concepts.length > 0 && (
                              <Box sx={{ mb: 1 }}>
                                <Typography variant="subtitle2" gutterBottom>
                                  Key Concepts:
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={0.5}>
                                  {step.concepts.map((concept, i) => (
                                    <Chip
                                      key={i}
                                      label={concept}
                                      size="small"
                                      variant="outlined"
                                    />
                                  ))}
                                </Box>
                              </Box>
                            )}
                            {step.milestone && (
                              <Box sx={{ mt: 2, p: 1, backgroundColor: 'success.light', borderRadius: 1 }}>
                                <Typography variant="subtitle2" color="white">
                                  Milestone: {step.milestone}
                                </Typography>
                              </Box>
                            )}
                          </CardContent>
                        </Card>
                      </TimelineContent>
                    </TimelineItem>
                  ))}
                </Timeline>
                
                <Box textAlign="center" mt={4}>
                  <Button onClick={restartProcess} variant="outlined" sx={{ mr: 2 }}>
                    Create Another Roadmap
                  </Button>
                  <Button 
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={handleDownloadClick}
                  >
                    Download Roadmap
                  </Button>
                  
                  <Menu
                    anchorEl={downloadAnchorEl}
                    open={Boolean(downloadAnchorEl)}
                    onClose={handleDownloadClose}
                  >
                    <MenuItem onClick={downloadAsPDF}>
                      <ListItemIcon>
                        <PdfIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText>Download as PDF</ListItemText>
                    </MenuItem>
                    <MenuItem onClick={downloadAsText}>
                      <ListItemIcon>
                        <TextIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText>Download as Text</ListItemText>
                    </MenuItem>
                  </Menu>
                </Box>
              </Box>
            )}

            {isLoading && (
              <Box textAlign="center" py={4}>
                <CircularProgress size={60} thickness={4} sx={{ mb: 2 }} />
                <Typography variant="h6" gutterBottom>
                  Generating your personalized roadmap...
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  This may take a few moments
                </Typography>
              </Box>
            )}
          </Paper>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default DishaGenRoadmap;