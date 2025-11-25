'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { ChevronDown, ChevronUp, RotateCcw, Home, Share2, Clock, CheckCircle, XCircle } from 'lucide-react'

const AGENT_ID = '69255545eb6b7de42273f31a'

const POPULAR_TOPICS = [
  { name: 'Science', icon: '🔬', color: 'from-blue-500 to-blue-600' },
  { name: 'History', icon: '📚', color: 'from-amber-500 to-amber-600' },
  { name: 'Technology', icon: '💻', color: 'from-purple-500 to-purple-600' },
  { name: 'Literature', icon: '✍️', color: 'from-pink-500 to-pink-600' },
  { name: 'Geography', icon: '🗺️', color: 'from-green-500 to-green-600' },
  { name: 'Mathematics', icon: '🔢', color: 'from-orange-500 to-orange-600' },
  { name: 'Art & Culture', icon: '🎨', color: 'from-red-500 to-red-600' },
  { name: 'Sports', icon: '⚽', color: 'from-cyan-500 to-cyan-600' },
]

interface Question {
  question_number: number
  question_text: string
  options: {
    A: string
    B: string
    C: string
    D: string
  }
  correct_answer: 'A' | 'B' | 'C' | 'D'
  explanation: string
}

interface Quiz {
  topic: string
  questions: Question[]
  difficulty: string
  total_questions: number
}

interface QuizResult {
  topic: string
  score: {
    correct_count: number
    total_questions: number
    percentage: number
    performance_tier: string
  }
  detailed_feedback: Array<{
    question_number: number
    question_text: string
    user_answer: string
    correct_answer: string
    is_correct: boolean
    explanation: string
    learning_insight: string
  }>
  performance_summary: {
    strengths: string[]
    areas_for_improvement: string[]
    encouragement_message: string
    next_steps: string
  }
}

export default function HomePage() {
  const [screen, setScreen] = useState<'dashboard' | 'quiz' | 'results'>('dashboard')
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(null)
  const [currentResults, setCurrentResults] = useState<QuizResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [customTopic, setCustomTopic] = useState('')
  const [quizHistory, setQuizHistory] = useState<Array<{ topic: string; score: number; date: string }>>([])
  const [showHistory, setShowHistory] = useState(false)
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({})
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [error, setError] = useState('')

  // Load quiz history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('quizHistory')
    if (saved) setQuizHistory(JSON.parse(saved))
  }, [])

  // Save quiz history
  const saveToHistory = (topic: string, score: number) => {
    const date = new Date().toLocaleDateString()
    const newHistory = [...quizHistory, { topic, score, date }]
    setQuizHistory(newHistory)
    localStorage.setItem('quizHistory', JSON.stringify(newHistory))
  }

  const generateQuiz = async (topic: string) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a quiz on the topic: "${topic}". Create exactly 10 multiple-choice questions with 4 options (A, B, C, D) each. Return ONLY valid JSON with no markdown or code blocks.`,
          agent_id: AGENT_ID,
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const quizData = typeof data.response === 'string' ? JSON.parse(data.response) : data.response
        setCurrentQuiz(quizData)
        setUserAnswers({})
        setCurrentQuestionIndex(0)
        setScreen('quiz')
      } else {
        setError('Failed to generate quiz. Please try again.')
      }
    } catch (err) {
      setError('Error generating quiz: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const handleQuestionAnswer = (answer: string) => {
    setUserAnswers({
      ...userAnswers,
      [currentQuiz!.questions[currentQuestionIndex].question_number]: answer,
    })
  }

  const allQuestionsAnswered = () => {
    return currentQuiz?.questions.every(q => userAnswers[q.question_number]) ?? false
  }

  const submitQuiz = async () => {
    if (!currentQuiz) return

    setLoading(true)
    setError('')
    try {
      const answersList = currentQuiz.questions.map(q => ({
        question_number: q.question_number,
        user_answer: userAnswers[q.question_number],
      }))

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Evaluate these quiz answers and provide detailed feedback. Quiz topic: "${currentQuiz.topic}".
Questions: ${JSON.stringify(currentQuiz.questions)}
User Answers: ${JSON.stringify(answersList)}
Return ONLY valid JSON with no markdown or code blocks with detailed feedback for each answer.`,
          agent_id: AGENT_ID,
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const resultsData = typeof data.response === 'string' ? JSON.parse(data.response) : data.response
        setCurrentResults(resultsData)

        // Save to history
        const percentage = resultsData.score?.percentage ?? 0
        saveToHistory(currentQuiz.topic, percentage)

        setScreen('results')
      } else {
        setError('Failed to evaluate quiz. Please try again.')
      }
    } catch (err) {
      setError('Error submitting quiz: ' + (err instanceof Error ? err.message : 'Unknown error'))
    } finally {
      setLoading(false)
    }
  }

  const retakeQuiz = () => {
    if (currentQuiz) {
      generateQuiz(currentQuiz.topic)
    }
  }

  const backToDashboard = () => {
    setScreen('dashboard')
    setCurrentQuiz(null)
    setCurrentResults(null)
    setUserAnswers({})
    setCurrentQuestionIndex(0)
  }

  // Dashboard Screen
  if (screen === 'dashboard') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-900 to-blue-900 text-white p-6 shadow-lg">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold">TestMaster 123</h1>
              <p className="text-purple-200">AI-Powered Quiz Generation</p>
            </div>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-2 px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition"
            >
              {showHistory ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              History
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto p-6">
          {error && (
            <Card className="mb-6 border-red-500 bg-red-950 text-red-100">
              <CardContent className="pt-6">{error}</CardContent>
            </Card>
          )}

          {/* Custom Topic Input */}
          <Card className="mb-8 bg-gradient-to-br from-slate-800 to-slate-700 border-slate-600 shadow-xl">
            <CardHeader className="border-b border-slate-600">
              <CardTitle className="text-white">Create Custom Quiz</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex gap-3">
                <Input
                  type="text"
                  placeholder="Enter any topic you want to learn about..."
                  value={customTopic}
                  onChange={e => setCustomTopic(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white placeholder-slate-400"
                  onKeyPress={e => e.key === 'Enter' && customTopic && generateQuiz(customTopic)}
                />
                <Button
                  onClick={() => customTopic && generateQuiz(customTopic)}
                  disabled={!customTopic || loading}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-8"
                >
                  {loading ? 'Generating...' : 'Generate Quiz'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Popular Topics Grid */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-6">Popular Topics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {POPULAR_TOPICS.map(topic => (
                <button
                  key={topic.name}
                  onClick={() => generateQuiz(topic.name)}
                  disabled={loading}
                  className="group"
                >
                  <Card className={`bg-gradient-to-br ${topic.color} border-0 text-white cursor-pointer transform transition hover:scale-105 hover:shadow-2xl h-40 flex flex-col items-center justify-center`}>
                    <div className="text-5xl mb-3">{topic.icon}</div>
                    <div className="text-lg font-semibold">{topic.name}</div>
                    <div className="text-sm opacity-80 group-hover:opacity-100 mt-2">Start Quiz</div>
                  </Card>
                </button>
              ))}
            </div>
          </div>

          {/* Quiz History */}
          {showHistory && quizHistory.length > 0 && (
            <Card className="bg-slate-800 border-slate-600">
              <CardHeader>
                <CardTitle className="text-white">Quiz History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {quizHistory.map((quiz, idx) => (
                    <div key={idx} className="flex justify-between items-center p-3 bg-slate-700 rounded-lg">
                      <div className="text-white">
                        <p className="font-semibold">{quiz.topic}</p>
                        <p className="text-sm text-slate-400">{quiz.date}</p>
                      </div>
                      <Badge className={`text-lg px-3 py-1 ${
                        quiz.score >= 80 ? 'bg-green-600' :
                        quiz.score >= 50 ? 'bg-yellow-600' :
                        'bg-red-600'
                      }`}>
                        {quiz.score}%
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    )
  }

  // Quiz Screen
  if (screen === 'quiz' && currentQuiz) {
    const question = currentQuiz.questions[currentQuestionIndex]
    const answerProgress = Object.keys(userAnswers).length

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h1 className="text-3xl font-bold text-white">{currentQuiz.topic}</h1>
                <p className="text-slate-400">Difficulty: {currentQuiz.difficulty}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={backToDashboard}
                className="border-slate-600 text-white hover:bg-slate-700"
              >
                <Home size={16} className="mr-2" />
                Back
              </Button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-slate-400">
                <span>Progress: {answerProgress}/{currentQuiz.total_questions} answered</span>
                <span>Question {currentQuestionIndex + 1}/{currentQuiz.total_questions}</span>
              </div>
              <Progress value={(answerProgress / currentQuiz.total_questions) * 100} className="h-2" />
            </div>
          </div>

          {/* Question Card */}
          <Card className="bg-slate-800 border-slate-600 shadow-xl mb-6">
            <CardHeader className="border-b border-slate-600">
              <div className="flex justify-between items-start">
                <CardTitle className="text-white text-xl">{question.question_text}</CardTitle>
                <Badge variant="secondary" className="ml-4">Q{question.question_number}</Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <RadioGroup
                value={userAnswers[question.question_number] || ''}
                onValueChange={handleQuestionAnswer}
              >
                <div className="space-y-4">
                  {(Object.entries(question.options) as [string, string][]).map(([key, value]) => (
                    <div key={key} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-slate-700 cursor-pointer transition">
                      <RadioGroupItem value={key} id={`option-${key}`} className="border-slate-400" />
                      <Label
                        htmlFor={`option-${key}`}
                        className="flex-1 cursor-pointer text-white"
                      >
                        <span className="font-semibold mr-3">{key}.</span>
                        {value}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex gap-3 justify-between">
            <Button
              onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
              disabled={currentQuestionIndex === 0}
              variant="outline"
              className="border-slate-600 text-white hover:bg-slate-700"
            >
              Previous
            </Button>

            {currentQuestionIndex < currentQuiz.total_questions - 1 ? (
              <Button
                onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              >
                Next
              </Button>
            ) : (
              <Button
                onClick={submitQuiz}
                disabled={!allQuestionsAnswered() || loading}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
              >
                {loading ? 'Submitting...' : 'Submit Answers'}
              </Button>
            )}
          </div>

          {/* Question Indicators */}
          <div className="mt-6 p-4 bg-slate-800 rounded-lg border border-slate-600">
            <p className="text-sm text-slate-400 mb-3">Question Overview</p>
            <div className="grid grid-cols-10 gap-2">
              {currentQuiz.questions.map(q => (
                <button
                  key={q.question_number}
                  onClick={() => setCurrentQuestionIndex(q.question_number - 1)}
                  className={`w-8 h-8 flex items-center justify-center rounded text-sm font-semibold transition ${
                    userAnswers[q.question_number]
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  {q.question_number}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Results Screen
  if (screen === 'results' && currentResults && currentQuiz) {
    const { score, detailed_feedback, performance_summary } = currentResults
    const percentage = score.percentage
    const performanceColor =
      percentage >= 80 ? 'text-green-400' :
      percentage >= 50 ? 'text-yellow-400' :
      'text-red-400'

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <div className="max-w-3xl mx-auto">
          {/* Results Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white mb-4">Quiz Complete!</h1>

            {/* Score Circle */}
            <div className="flex justify-center mb-8">
              <div className={`relative w-48 h-48 rounded-full border-8 border-slate-600 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-700 shadow-2xl`}>
                <div className="text-center">
                  <div className={`text-6xl font-bold ${performanceColor}`}>{percentage}%</div>
                  <div className={`text-xl font-semibold ${performanceColor}`}>{score.performance_tier}</div>
                  <div className="text-slate-400 text-sm mt-2">{score.correct_count}/{score.total_questions}</div>
                </div>
              </div>
            </div>

            <p className="text-lg text-slate-300">{performance_summary.encouragement_message}</p>
          </div>

          {/* Performance Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card className="bg-gradient-to-br from-green-900 to-green-800 border-green-600 text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-2">
                  <CheckCircle className="text-green-400" size={24} />
                </div>
                <div className="text-3xl font-bold text-green-200">{score.correct_count}</div>
                <div className="text-sm text-green-300">Correct</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-red-900 to-red-800 border-red-600 text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-2">
                  <XCircle className="text-red-400" size={24} />
                </div>
                <div className="text-3xl font-bold text-red-200">{score.total_questions - score.correct_count}</div>
                <div className="text-sm text-red-300">Incorrect</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-blue-900 to-blue-800 border-blue-600 text-center">
              <CardContent className="pt-6">
                <div className="flex justify-center mb-2">
                  <Clock className="text-blue-400" size={24} />
                </div>
                <div className="text-3xl font-bold text-blue-200">Topic</div>
                <div className="text-sm text-blue-300 truncate">{currentQuiz.topic}</div>
              </CardContent>
            </Card>
          </div>

          {/* Strengths & Areas */}
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <Card className="bg-slate-800 border-slate-600">
              <CardHeader>
                <CardTitle className="text-white">Your Strengths</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {performance_summary.strengths.map((strength, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-slate-300">
                      <span className="text-green-400 font-bold mt-1">✓</span>
                      <span>{strength}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card className="bg-slate-800 border-slate-600">
              <CardHeader>
                <CardTitle className="text-white">Areas to Improve</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {performance_summary.areas_for_improvement.map((area, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-slate-300">
                      <span className="text-yellow-400 font-bold mt-1">•</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Feedback */}
          <Card className="bg-slate-800 border-slate-600 mb-8">
            <CardHeader>
              <CardTitle className="text-white">Answer Review</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {detailed_feedback.map((feedback, idx) => {
                  const isCorrect = feedback.is_correct
                  return (
                    <AccordionItem key={idx} value={`question-${idx}`} className="border-slate-600">
                      <AccordionTrigger className="text-white hover:text-slate-300 py-4">
                        <div className="flex items-start gap-3 text-left">
                          <div className={`mt-1 ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                            {isCorrect ? <CheckCircle size={20} /> : <XCircle size={20} />}
                          </div>
                          <div>
                            <p className="font-semibold text-white">Q{feedback.question_number}: {feedback.question_text}</p>
                            <p className="text-sm text-slate-400 mt-1">Your answer: {feedback.user_answer}</p>
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="bg-slate-700 rounded p-4 space-y-3">
                        <div>
                          <p className="text-sm text-slate-400">Your Answer</p>
                          <p className={`text-white font-semibold ${isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                            {feedback.user_answer} - {currentQuiz.questions.find(q => q.question_number === feedback.question_number)?.options[feedback.user_answer as keyof typeof currentQuiz.questions[0]['options']] || 'N/A'}
                          </p>
                        </div>
                        {!isCorrect && (
                          <div>
                            <p className="text-sm text-slate-400">Correct Answer</p>
                            <p className="text-white font-semibold text-green-400">
                              {feedback.correct_answer} - {currentQuiz.questions.find(q => q.question_number === feedback.question_number)?.options[feedback.correct_answer as keyof typeof currentQuiz.questions[0]['options']] || 'N/A'}
                            </p>
                          </div>
                        )}
                        <Separator className="bg-slate-600" />
                        <div>
                          <p className="text-sm text-slate-400 mb-2">Explanation</p>
                          <p className="text-slate-200">{feedback.explanation}</p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-400 mb-2">Learning Insight</p>
                          <p className="text-slate-200">{feedback.learning_insight}</p>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  )
                })}
              </Accordion>
            </CardContent>
          </Card>

          {/* Next Steps */}
          <Card className="bg-gradient-to-r from-purple-900 to-blue-900 border-purple-600 mb-8">
            <CardHeader>
              <CardTitle className="text-white">Next Steps</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-slate-200">{performance_summary.next_steps}</p>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex gap-3 justify-center">
            <Button
              onClick={retakeQuiz}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
              disabled={loading}
            >
              <RotateCcw size={16} className="mr-2" />
              {loading ? 'Generating...' : 'Retake Quiz'}
            </Button>
            <Button
              onClick={backToDashboard}
              variant="outline"
              className="border-slate-600 text-white hover:bg-slate-700"
            >
              <Home size={16} className="mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
