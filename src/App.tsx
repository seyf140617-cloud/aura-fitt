/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, ReactNode } from 'react';
import { 
  Dumbbell, 
  LayoutDashboard, 
  History, 
  Sparkles, 
  Plus, 
  ChevronRight, 
  TrendingUp, 
  Calendar,
  User as UserIcon,
  Save,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  Utensils,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { GoogleGenAI, Type } from "@google/genai";
import { cn } from './lib/utils';
import { Workout, Exercise, UserProfile, TrainingPlan, Food, LoggedFood, NutritionGoals } from './types';
import { translations } from './lib/translations';

// --- Constants & Initial Data ---
const STORAGE_KEY = 'forge_fitness_data';

const INITIAL_PROFILE: UserProfile = {
  name: 'Athlete',
  gender: 'male',
  age: 25,
  weight: 75,
  height: 180,
  goal: 'Build Muscle',
  experienceLevel: 'intermediate',
  activityLevel: 'moderate',
  medicalConditions: '',
  medications: '',
  availableEquipment: 'Full Gym',
  language: 'en'
};

const FOOD_DATABASE: Food[] = [
  { id: '1', name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: '100g' },
  { id: '2', name: 'Brown Rice', calories: 111, protein: 2.6, carbs: 23, fat: 0.9, servingSize: '100g' },
  { id: '3', name: 'Broccoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, servingSize: '100g' },
  { id: '4', name: 'Oatmeal', calories: 150, protein: 5, carbs: 27, fat: 2.5, servingSize: '40g' },
  { id: '5', name: 'Egg (Large)', calories: 70, protein: 6, carbs: 0.6, fat: 5, servingSize: '1 egg' },
  { id: '6', name: 'Avocado', calories: 160, protein: 2, carbs: 8.5, fat: 14.7, servingSize: '100g' },
  { id: '7', name: 'Greek Yogurt', calories: 59, protein: 10, carbs: 3.6, fat: 0.4, servingSize: '100g' },
  { id: '8', name: 'Almonds', calories: 579, protein: 21, carbs: 22, fat: 49, servingSize: '100g' },
  { id: '9', name: 'Salmon', calories: 208, protein: 20, carbs: 0, fat: 13, servingSize: '100g' },
  { id: '10', name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, servingSize: '100g' },
];

// --- Components ---

const Logo = ({ className }: { className?: string }) => (
  <div className={cn("flex items-center gap-3", className)}>
    <svg width="40" height="40" viewBox="0 0 60 60" className="drop-shadow-sm">
      <circle cx="30" cy="30" r="28" fill="#AFA9EC"/>
      <circle cx="30" cy="30" r="20" fill="#7F77DD"/>
      <circle cx="30" cy="30" r="12" fill="#534AB7"/>
      <line x1="30" y1="10" x2="30" y2="50" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="10" y1="30" x2="50" y2="30" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
    </svg>
    <div className="flex items-baseline gap-1">
      <span className="text-2xl font-bold tracking-tight text-[#534AB7]">Aura</span>
      <span className="text-2xl font-light tracking-tight text-[#888780]">Fit</span>
    </div>
  </div>
);

const Card = ({ children, className, title, subtitle }: { children: ReactNode, className?: string, title?: string, subtitle?: string, key?: React.Key }) => (
  <div className={cn("bg-surface border border-line rounded-2xl p-6 overflow-hidden shadow-sm", className)}>
    {(title || subtitle) && (
      <div className="mb-6">
        {title && <h3 className="text-xl font-semibold tracking-tight text-dark">{title}</h3>}
        {subtitle && <p className="text-sm text-[#888780]">{subtitle}</p>}
      </div>
    )}
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className, 
  disabled,
  loading
}: { 
  children: ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger',
  className?: string,
  disabled?: boolean,
  loading?: boolean
}) => {
  const variants = {
    primary: 'bg-brand text-white hover:bg-brand/90 shadow-md shadow-brand/20',
    secondary: 'bg-black/5 text-[#2D2D2D] hover:bg-black/10',
    ghost: 'bg-transparent text-[#888780] hover:text-[#2D2D2D] hover:bg-black/5',
    danger: 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
  };

  return (
    <button 
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "px-4 py-2 rounded-xl font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
};

const Input = ({ label, ...props }: { label?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="space-y-1.5">
    {label && <label className="text-xs font-semibold uppercase tracking-wider text-[#888780]">{label}</label>}
    <input 
      {...props}
      className="w-full bg-black/5 border border-line rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand transition-colors text-dark placeholder:text-black/20"
    />
  </div>
);

const Select = ({ label, options, value, onChange }: { label?: string, options: { label: string, value: string }[], value: string, onChange: (val: string) => void }) => (
  <div className="space-y-1.5">
    {label && <label className="text-xs font-semibold uppercase tracking-wider text-[#888780]">{label}</label>}
    <select 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-black/5 border border-line rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand transition-colors text-dark appearance-none"
    >
      {options.map(opt => <option key={opt.value} value={opt.value} className="bg-white">{opt.label}</option>)}
    </select>
  </div>
);

const TextArea = ({ label, ...props }: { label?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div className="space-y-1.5">
    {label && <label className="text-xs font-semibold uppercase tracking-wider text-[#888780]">{label}</label>}
    <textarea 
      {...props}
      className="w-full bg-black/5 border border-line rounded-xl px-4 py-2.5 focus:outline-none focus:border-brand transition-colors text-dark placeholder:text-black/20 min-h-[100px] resize-none"
    />
  </div>
);

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workout' | 'history' | 'plans' | 'profile' | 'nutrition'>('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);
  const [currentWorkout, setCurrentWorkout] = useState<Partial<Workout> | null>(null);
  const [trainingPlan, setTrainingPlan] = useState<TrainingPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [loggedFoods, setLoggedFoods] = useState<LoggedFood[]>([]);
  const [foodSearch, setFoodSearch] = useState('');
  const [moodAdvice, setMoodAdvice] = useState<string | null>(null);
  const [isGeneratingAdvice, setIsGeneratingAdvice] = useState(false);

  const t = translations[profile.language || 'en'];
  const isRtl = profile.language === 'ar';

  // Load data
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      setWorkouts(data.workouts || []);
      setProfile(data.profile || INITIAL_PROFILE);
      setTrainingPlan(data.trainingPlan || null);
      setLoggedFoods(data.loggedFoods || []);
    }
  }, []);

  // Save data
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ workouts, profile, trainingPlan, loggedFoods }));
  }, [workouts, profile, trainingPlan, loggedFoods]);

  const stats = useMemo(() => {
    const totalWorkouts = workouts.length;
    const thisMonth = workouts.filter(w => {
      const date = new Date(w.date);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    
    // Calculate total volume
    const totalVolume = workouts.reduce((acc, w) => {
      return acc + w.exercises.reduce((eAcc, e) => {
        return eAcc + e.sets.reduce((sAcc, s) => sAcc + (s.reps * s.weight), 0);
      }, 0);
    }, 0);

    return { totalWorkouts, thisMonth, totalVolume };
  }, [workouts]);

  const nutritionGoals = useMemo((): NutritionGoals => {
    // Basic BMR calculation (Mifflin-St Jeor Equation)
    let bmr = (10 * profile.weight) + (6.25 * profile.height) - (5 * profile.age);
    bmr = profile.gender === 'male' ? bmr + 5 : bmr - 161;

    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    let tdee = bmr * activityMultipliers[profile.activityLevel || 'moderate'];

    // Adjust based on goal
    if (profile.goal === 'Build Muscle') tdee += 300;
    if (profile.goal === 'Lose Weight') tdee -= 500;

    const calories = Math.round(tdee);
    
    // Macro splits (Protein: 30%, Carbs: 40%, Fat: 30%)
    const protein = Math.round((calories * 0.3) / 4);
    const carbs = Math.round((calories * 0.4) / 4);
    const fat = Math.round((calories * 0.3) / 9);

    return { calories, protein, carbs, fat };
  }, [profile]);

  const todayNutrition = useMemo(() => {
    const today = new Date().toLocaleDateString();
    const foods = loggedFoods.filter(f => new Date(f.timestamp).toLocaleDateString() === today);
    
    return foods.reduce((acc, f) => ({
      calories: acc.calories + (f.calories * f.servings),
      protein: acc.protein + (f.protein * f.servings),
      carbs: acc.carbs + (f.carbs * f.servings),
      fat: acc.fat + (f.fat * f.servings),
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [loggedFoods]);

  const filteredFoods = useMemo(() => {
    if (!foodSearch) return [];
    return FOOD_DATABASE.filter(f => f.name.toLowerCase().includes(foodSearch.toLowerCase()));
  }, [foodSearch]);

  const logFood = (food: Food) => {
    const newLog: LoggedFood = {
      ...food,
      logId: Math.random().toString(36).substr(2, 9),
      servings: 1,
      timestamp: new Date().toISOString()
    };
    setLoggedFoods([newLog, ...loggedFoods]);
    setFoodSearch('');
  };

  const chartData = useMemo(() => {
    return workouts.slice(-7).map(w => ({
      date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      volume: w.exercises.reduce((eAcc, e) => {
        return eAcc + e.sets.reduce((sAcc, s) => sAcc + (s.reps * s.weight), 0);
      }, 0)
    }));
  }, [workouts]);

  const generatePlan = async () => {
    setIsGeneratingPlan(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const medicalContext = (profile.medicalConditions || profile.medications) 
        ? `IMPORTANT: The user has the following medical conditions: ${profile.medicalConditions || 'None'} and takes these medications: ${profile.medications || 'None'}. Ensure the training plan is safe and avoids high-risk movements if necessary.`
        : "";

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `You are a professional fitness coach named Aura. 
          User Profile: Name: ${profile.name}, Age: ${profile.age}, Weight: ${profile.weight}kg, Height: ${profile.height}cm, Level: ${profile.experienceLevel}, Goal: ${profile.goal}. 
          Equipment: ${profile.availableEquipment || 'Full Gym'}. 
          ${medicalContext} 
          Provide a personalized weekly training plan (4 weeks) in ${profile.language === 'ar' ? 'Arabic' : 'English'}. 
          Return as JSON.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    exercises: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          sets: { type: Type.STRING },
                          reps: { type: Type.STRING },
                          notes: { type: Type.STRING }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (response.text) {
        setTrainingPlan(JSON.parse(response.text));
        setActiveTab('plans');
      }
    } catch (error) {
      console.error("Error generating plan:", error);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const generateMoodAdvice = async () => {
    if (!profile.mood) return;
    setIsGeneratingAdvice(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = t.moodPrompt
        .replace('{mood}', profile.mood)
        .replace('{lang}', profile.language === 'ar' ? 'Arabic' : 'English');
      
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt
      });

      if (response.text) {
        setMoodAdvice(response.text);
      }
    } catch (error) {
      console.error("Error generating advice:", error);
    } finally {
      setIsGeneratingAdvice(false);
    }
  };

  const startWorkout = () => {
    setCurrentWorkout({
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      exercises: []
    });
    setActiveTab('workout');
  };

  const addExercise = () => {
    if (!currentWorkout) return;
    const newExercise: Exercise = {
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      sets: [{ reps: 0, weight: 0 }]
    };
    setCurrentWorkout({
      ...currentWorkout,
      exercises: [...(currentWorkout.exercises || []), newExercise]
    });
  };

  const saveWorkout = () => {
    if (!currentWorkout || !currentWorkout.exercises?.length) return;
    setWorkouts([currentWorkout as Workout, ...workouts]);
    setCurrentWorkout(null);
    setActiveTab('history');
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col md:flex-row" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Sidebar */}
      <nav className={cn(
        "w-full md:w-64 border-b md:border-b-0 p-4 flex md:flex-col gap-2 sticky top-0 bg-surface z-50 overflow-x-auto md:overflow-x-visible",
        isRtl ? "md:border-l border-line" : "md:border-r border-line"
      )}>
        <div className="hidden md:flex items-center px-2 py-6 mb-4">
          <Logo />
        </div>
        
        {[
          { id: 'dashboard', icon: LayoutDashboard, label: t.dashboard },
          { id: 'workout', icon: Plus, label: t.newWorkout },
          { id: 'history', icon: History, label: t.history },
          { id: 'nutrition', icon: Utensils, label: t.nutrition },
          { id: 'plans', icon: Sparkles, label: t.aiPlans },
          { id: 'profile', icon: UserIcon, label: t.profile }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap",
              activeTab === tab.id ? "bg-brand text-white shadow-lg shadow-brand/20" : "text-[#888780] hover:text-[#2D2D2D] hover:bg-black/5"
            )}
          >
            <tab.icon className="w-5 h-5" />
            <span className="font-medium">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-dark">{t.welcomeBack}, {profile.name}</h2>
                  <p className="text-[#888780]">{t.feelEnergy}</p>
                </div>
                <Button onClick={startWorkout} className="px-8 py-4 text-lg">
                  <Plus className="w-5 h-5" /> {t.beginWorkout}
                </Button>
              </header>

              <Card title={t.howFeelToday} className="bg-brand/5 border-brand/20">
                <div className="flex flex-wrap gap-3">
                  {[
                    { id: 'energetic', label: t.moodEnergetic, icon: '⚡' },
                    { id: 'normal', label: t.moodNormal, icon: '😊' },
                    { id: 'tired', label: t.moodTired, icon: '😴' },
                    { id: 'stressed', label: t.moodStressed, icon: '🧘' },
                    { id: 'sore', label: t.moodSore, icon: '🩹' }
                  ].map(mood => (
                    <button
                      key={mood.id}
                      onClick={() => setProfile({ ...profile, mood: mood.id as any })}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-full border transition-all",
                        profile.mood === mood.id 
                          ? "bg-brand text-white border-brand shadow-md" 
                          : "bg-white text-[#888780] border-line hover:border-brand/50"
                      )}
                    >
                      <span>{mood.icon}</span>
                      <span className="font-medium">{mood.label}</span>
                    </button>
                  ))}
                </div>

                {profile.mood && (
                  <div className="mt-6 pt-6 border-t border-brand/10">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-brand flex items-center gap-2">
                        <Sparkles className="w-4 h-4" /> {t.auraMoodAdvice}
                      </h4>
                      <Button 
                        variant="ghost" 
                        onClick={generateMoodAdvice}
                        loading={isGeneratingAdvice}
                        className="text-brand hover:bg-brand/10 text-sm py-1 h-auto"
                      >
                        {t.getAdvice}
                      </Button>
                    </div>
                    {moodAdvice ? (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 bg-white rounded-xl border border-brand/10 text-dark/80 italic leading-relaxed"
                      >
                        "{moodAdvice}"
                      </motion.div>
                    ) : (
                      <p className="text-sm text-[#888780] italic">Select your mood and click "Get Advice" to let Aura guide your session.</p>
                    )}
                  </div>
                )}
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card title={t.dashboard} subtitle="Lifetime activity">
                  <div className="text-4xl font-display italic">{stats.totalWorkouts}</div>
                </Card>
                <Card title="This Month" subtitle="Consistency is key">
                  <div className="text-4xl font-display italic">{stats.thisMonth}</div>
                </Card>
                <Card title={t.volumeProgress} subtitle={t.weightKg}>
                  <div className="text-4xl font-display italic">{(stats.totalVolume / 1000).toFixed(1)}k</div>
                </Card>
              </div>

              <Card title={t.volumeProgress} subtitle={t.last7Workouts}>
                <div className="h-64 w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#534AB7" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#534AB7" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E3DB" vertical={false} />
                      <XAxis dataKey="date" stroke="#888780" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#888780" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E3DB', borderRadius: '12px' }}
                        itemStyle={{ color: '#534AB7' }}
                      />
                      <Area type="monotone" dataKey="volume" stroke="#534AB7" fillOpacity={1} fill="url(#colorVolume)" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card title={t.activePlan} subtitle={t.currentSchedule}>
                  {trainingPlan ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-black/5 rounded-xl border border-line">
                        <h4 className="font-bold text-brand">{trainingPlan.name}</h4>
                        <p className="text-sm text-dark/60 line-clamp-2">{trainingPlan.description}</p>
                      </div>
                      <Button variant="secondary" onClick={() => setActiveTab('plans')} className="w-full">
                        {t.viewFullPlan} <ChevronRight className={cn("w-4 h-4", isRtl && "rotate-180")} />
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-8 space-y-4">
                      <Sparkles className="w-12 h-12 text-brand mx-auto opacity-50" />
                      <p className="text-[#888780]">{t.noActivePlan}</p>
                      <Button variant="secondary" onClick={() => setActiveTab('plans')}>{t.generatePlan}</Button>
                    </div>
                  )}
                </Card>
                
                <Card title={t.recentHistory} subtitle={t.last3Sessions}>
                  <div className="space-y-3">
                    {workouts.slice(0, 3).map(w => (
                      <div key={w.id} className="flex items-center justify-between p-3 bg-black/5 rounded-xl border border-line">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-black/10 rounded-lg flex items-center justify-center">
                            <Calendar className="w-4 h-4 text-[#888780]" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-dark">{new Date(w.date).toLocaleDateString(profile.language === 'ar' ? 'ar-EG' : 'en-US')}</div>
                            <div className="text-xs text-[#888780]">{w.exercises.length} {t.exercises}</div>
                          </div>
                        </div>
                        <ChevronRight className={cn("w-4 h-4 text-black/10", isRtl && "rotate-180")} />
                      </div>
                    ))}
                    <Button variant="ghost" onClick={() => setActiveTab('history')} className="w-full">{t.viewAll}</Button>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {activeTab === 'nutrition' && (
            <motion.div 
              key="nutrition"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <header>
                <h2 className="text-3xl font-bold tracking-tight text-dark">{t.nutritionTracker}</h2>
                <p className="text-[#888780]">{t.fuelBody}</p>
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2" title={t.dailyProgress} subtitle={t.caloriesMacros}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                    <div className="h-64 relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: t.consumed, value: todayNutrition.calories },
                              { name: t.remaining, value: Math.max(0, nutritionGoals.calories - todayNutrition.calories) }
                            ]}
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            <Cell fill="#534AB7" />
                            <Cell fill="#E5E3DB" />
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-bold text-dark">{todayNutrition.calories}</span>
                        <span className="text-xs text-[#888780] uppercase tracking-widest">{t.of} {nutritionGoals.calories} {t.kcal}</span>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {[
                        { label: t.protein, current: todayNutrition.protein, goal: nutritionGoals.protein, color: '#534AB7', unit: 'g' },
                        { label: t.carbs, current: todayNutrition.carbs, goal: nutritionGoals.carbs, color: '#AFA9EC', unit: 'g' },
                        { label: t.fat, current: todayNutrition.fat, goal: nutritionGoals.fat, color: '#1D9E75', unit: 'g' }
                      ].map(macro => (
                        <div key={macro.label} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium text-dark/70">{macro.label}</span>
                            <span className="text-[#888780]">{macro.current}{macro.unit} / {macro.goal}{macro.unit}</span>
                          </div>
                          <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                            <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, (macro.current / macro.goal) * 100)}%` }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: macro.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card title={t.logFood} subtitle={t.searchFood}>
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                      <input 
                        type="text"
                        placeholder={t.searchFood}
                        value={foodSearch}
                        onChange={(e) => setFoodSearch(e.target.value)}
                        className="w-full bg-black/5 border border-line rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-brand transition-colors text-dark text-sm"
                      />
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                      {filteredFoods.map(food => (
                        <button 
                          key={food.id}
                          onClick={() => logFood(food)}
                          className={cn(
                            "w-full flex items-center justify-between p-3 bg-black/5 hover:bg-black/10 rounded-xl border border-line transition-colors group",
                            isRtl ? "text-right" : "text-left"
                          )}
                        >
                          <div>
                            <div className="text-sm font-medium group-hover:text-brand transition-colors text-[#2D2D2D]">{food.name}</div>
                            <div className="text-xs text-[#888780]">{food.servingSize} • {food.calories} {t.kcal}</div>
                          </div>
                          <Plus className="w-4 h-4 text-black/20 group-hover:text-brand" />
                        </button>
                      ))}
                      {foodSearch && filteredFoods.length === 0 && (
                        <p className="text-center text-xs text-[#888780] py-4">{t.noFoodsFound}</p>
                      )}
                      {!foodSearch && (
                        <p className="text-center text-xs text-[#888780] py-4 italic">{t.typeToSearch}</p>
                      )}
                    </div>
                  </div>
                </Card>
              </div>

              <Card title={t.todaysLog} subtitle="Recent entries">
                <div className="space-y-3">
                  {loggedFoods.filter(f => new Date(f.timestamp).toLocaleDateString() === new Date().toLocaleDateString()).length === 0 ? (
                    <div className="text-center py-8 text-white/30 italic text-sm">{t.noFoodsLogged}</div>
                  ) : (
                    loggedFoods
                      .filter(f => new Date(f.timestamp).toLocaleDateString() === new Date().toLocaleDateString())
                      .map(log => (
                        <div key={log.logId} className="flex items-center justify-between p-4 bg-black/5 rounded-xl border border-line">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-black/5 rounded-lg flex items-center justify-center">
                              <Utensils className="w-5 h-5 text-black/30" />
                            </div>
                            <div>
                              <div className="font-medium text-dark">{log.name}</div>
                              <div className="text-xs text-[#888780]">
                                {log.servings} {t.serving} • {log.calories * log.servings} {t.kcal} (P: {log.protein * log.servings}g, C: {log.carbs * log.servings}g, F: {log.fat * log.servings}g)
                              </div>
                            </div>
                          </div>
                          <Button 
                            variant="ghost" 
                            onClick={() => setLoggedFoods(loggedFoods.filter(f => f.logId !== log.logId))}
                            className="text-black/20 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))
                  )}
                </div>
              </Card>
            </motion.div>
          )}
          {activeTab === 'workout' && (
            <motion.div 
              key="workout"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              {!currentWorkout ? (
                <div className="text-center py-20 space-y-6">
                  <div className="w-20 h-20 bg-energy/10 rounded-full flex items-center justify-center mx-auto">
                    <Dumbbell className="w-10 h-10 text-energy" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold text-dark">{t.startNewSession}</h2>
                    <p className="text-[#888780]">{t.trackProgress}</p>
                  </div>
                  <Button onClick={startWorkout} className="px-12 py-6 text-xl bg-energy hover:bg-energy/90 shadow-energy/20">
                    <Plus className="w-6 h-6" /> {t.beginWorkout}
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold">{t.logFood}</h2>
                    <Button variant="ghost" onClick={() => setCurrentWorkout(null)} className="text-red-400 hover:bg-red-500/10">
                      <X className="w-5 h-5" /> {isRtl ? 'إلغاء' : 'Cancel'}
                    </Button>
                  </div>

                  <div className="space-y-6">
                    {currentWorkout.exercises?.map((exercise, eIdx) => (
                      <Card key={exercise.id} className="relative">
                        <div className="flex items-center gap-4 mb-4">
                          <Input 
                            placeholder={t.exerciseName} 
                            value={exercise.name}
                            onChange={(e) => {
                              const newExercises = [...(currentWorkout.exercises || [])];
                              newExercises[eIdx].name = e.target.value;
                              setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                            }}
                            className="flex-1"
                          />
                          <Button 
                            variant="ghost" 
                            onClick={() => {
                              const newExercises = currentWorkout.exercises?.filter((_, i) => i !== eIdx);
                              setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                            }}
                            className="text-white/20 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>

                        <div className="space-y-3">
                          <div className="grid grid-cols-4 gap-4 text-[10px] font-bold uppercase tracking-widest text-dark/30 px-2">
                            <div>{isRtl ? 'جولة' : 'Set'}</div>
                            <div>{t.weightKg}</div>
                            <div>{t.reps}</div>
                            <div></div>
                          </div>
                          {exercise.sets.map((set, sIdx) => (
                            <div key={sIdx} className="grid grid-cols-4 gap-4 items-center">
                              <div className="bg-white/5 rounded-lg py-2 text-center text-sm font-mono">{sIdx + 1}</div>
                              <input 
                                type="number"
                                value={set.weight || ''}
                                onChange={(e) => {
                                  const newExercises = [...(currentWorkout.exercises || [])];
                                  newExercises[eIdx].sets[sIdx].weight = Number(e.target.value);
                                  setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                                }}
                                className="bg-white/5 border border-line rounded-lg px-3 py-2 text-sm focus:border-brand outline-none"
                              />
                              <input 
                                type="number"
                                value={set.reps || ''}
                                onChange={(e) => {
                                  const newExercises = [...(currentWorkout.exercises || [])];
                                  newExercises[eIdx].sets[sIdx].reps = Number(e.target.value);
                                  setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                                }}
                                className="bg-white/5 border border-line rounded-lg px-3 py-2 text-sm focus:border-brand outline-none"
                              />
                              <Button 
                                variant="ghost" 
                                onClick={() => {
                                  const newExercises = [...(currentWorkout.exercises || [])];
                                  newExercises[eIdx].sets = newExercises[eIdx].sets.filter((_, i) => i !== sIdx);
                                  setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                                }}
                                className="text-white/20 hover:text-red-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                          <Button 
                            variant="secondary" 
                            onClick={() => {
                              const newExercises = [...(currentWorkout.exercises || [])];
                              newExercises[eIdx].sets.push({ reps: 0, weight: 0 });
                              setCurrentWorkout({ ...currentWorkout, exercises: newExercises });
                            }}
                            className="w-full py-2 text-xs"
                          >
                            <Plus className="w-3 h-3" /> {t.addSet}
                          </Button>
                        </div>
                      </Card>
                    ))}

                    <Button variant="secondary" onClick={addExercise} className="w-full py-4 border-dashed border-2 border-black/10 bg-transparent hover:bg-black/5">
                      <Plus className="w-5 h-5" /> {t.addExercise}
                    </Button>

                    <Button onClick={saveWorkout} className="w-full py-4 text-lg mt-8 shadow-xl bg-energy hover:bg-energy/90 shadow-energy/20">
                      <Save className="w-5 h-5" /> {t.finishWorkout}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <h2 className="text-3xl font-bold tracking-tight">{t.workoutHistory}</h2>
              
              {workouts.length === 0 ? (
                <div className="text-center py-20 bg-surface border border-line rounded-2xl">
                  <History className="w-12 h-12 text-black/10 mx-auto mb-4" />
                  <p className="text-[#888780]">{t.noWorkoutsLogged}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {workouts.map(w => (
                    <Card key={w.id} title={new Date(w.date).toLocaleDateString(profile.language === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}>
                      <div className="space-y-4">
                        {w.exercises.map(e => (
                          <div key={e.id} className="border-t border-line pt-4 first:border-0 first:pt-0">
                            <div className="font-bold text-brand mb-2">{e.name}</div>
                            <div className="flex flex-wrap gap-2">
                              {e.sets.map((s, i) => (
                                <div key={i} className="px-3 py-1 bg-black/5 rounded-lg text-xs border border-line text-[#2D2D2D]">
                                  {s.weight}kg × {s.reps}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                        <div className="flex justify-end pt-4 border-t border-line">
                          <Button 
                            variant="ghost" 
                            onClick={() => setWorkouts(workouts.filter(item => item.id !== w.id))}
                            className="text-red-400/50 hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" /> {t.delete}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'plans' && (
            <motion.div 
              key="plans"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight text-dark">{t.aiTrainingPlans}</h2>
                  <p className="text-[#888780]">{t.personalizedRoutines}</p>
                </div>
                <Button onClick={generatePlan} loading={isGeneratingPlan} className="px-8">
                  <Sparkles className="w-5 h-5" /> {isGeneratingPlan ? t.auraThinking : t.startWithAura}
                </Button>
              </div>

              {isGeneratingPlan ? (
                <div className="text-center py-20 space-y-4">
                  <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto" />
                  <p className="text-xl font-medium animate-pulse text-dark">{t.auraThinking}</p>
                  <p className="text-[#888780] max-w-md mx-auto">{t.auraAnalyzing}</p>
                </div>
              ) : trainingPlan ? (
                <div className="space-y-8">
                  <Card className="bg-brand/5 border-brand/20">
                    <h3 className="text-2xl font-bold text-brand mb-2">{trainingPlan.name}</h3>
                    <p className="text-[#2D2D2D]/70 leading-relaxed">{trainingPlan.description}</p>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {trainingPlan.days.map((day, idx) => (
                      <Card key={idx} title={day.day}>
                        <div className="space-y-4">
                          {day.exercises.map((ex, exIdx) => (
                            <div key={exIdx} className="flex gap-4 p-4 bg-black/5 rounded-xl border border-line">
                              <div className="flex-1">
                                <div className="font-bold text-[#2D2D2D] mb-1">{ex.name}</div>
                                <div className="text-sm text-[#888780]">{ex.sets} sets × {ex.reps} reps</div>
                                {ex.notes && <div className="text-xs text-brand/60 mt-2 italic">Note: {ex.notes}</div>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 bg-surface border border-line rounded-2xl">
                  <Sparkles className="w-12 h-12 text-black/10 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2 text-dark">{t.noPlanGenerated}</h3>
                  <p className="text-[#888780] mb-6">{t.updateProfilePrompt}</p>
                  <Button onClick={generatePlan}>{t.startWithAura}</Button>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-xl mx-auto space-y-8"
            >
              <h2 className="text-3xl font-bold tracking-tight">{t.yourProfile}</h2>
              
              <Card className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <Select 
                    label={t.language}
                    value={profile.language}
                    onChange={(val) => setProfile({ ...profile, language: val as any })}
                    options={[
                      { label: t.english, value: 'en' },
                      { label: t.arabic, value: 'ar' }
                    ]}
                  />
                  <Input 
                    label={t.name} 
                    value={profile.name} 
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })} 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input 
                    label={t.age} 
                    type="number"
                    value={profile.age} 
                    onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })} 
                  />
                  <Select 
                    label={t.gender}
                    value={profile.gender}
                    onChange={(val) => setProfile({ ...profile, gender: val as any })}
                    options={[
                      { label: t.male, value: 'male' },
                      { label: t.female, value: 'female' },
                      { label: t.other, value: 'other' }
                    ]}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <Select 
                    label={t.experience}
                    value={profile.experienceLevel}
                    onChange={(val) => setProfile({ ...profile, experienceLevel: val as any })}
                    options={[
                      { label: t.beginner, value: 'beginner' },
                      { label: t.intermediate, value: 'intermediate' },
                      { label: t.advanced, value: 'advanced' }
                    ]}
                  />
                  <Input 
                    label={t.weightKg} 
                    type="number"
                    value={profile.weight} 
                    onChange={(e) => setProfile({ ...profile, weight: Number(e.target.value) })} 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Input 
                    label={t.heightCm} 
                    type="number"
                    value={profile.height} 
                    onChange={(e) => setProfile({ ...profile, height: Number(e.target.value) })} 
                  />
                  <Select 
                    label={t.activityLevel}
                    value={profile.activityLevel}
                    onChange={(val) => setProfile({ ...profile, activityLevel: val as any })}
                    options={[
                      { label: t.sedentary, value: 'sedentary' },
                      { label: t.light, value: 'light' },
                      { label: t.moderate, value: 'moderate' },
                      { label: t.active, value: 'active' },
                      { label: t.veryActive, value: 'very_active' }
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <Select 
                    label={t.primaryGoal}
                    value={profile.goal}
                    onChange={(val) => setProfile({ ...profile, goal: val })}
                    options={[
                      { label: t.buildMuscle, value: 'Build Muscle' },
                      { label: t.loseWeight, value: 'Lose Weight' },
                      { label: t.increaseStrength, value: 'Increase Strength' },
                      { label: t.generalFitness, value: 'General Fitness' },
                      { label: t.endurance, value: 'Endurance' }
                    ]}
                  />
                </div>

                <div className="space-y-4 pt-4 border-t border-line">
                  <div className="flex items-center gap-2 text-brand">
                    <History className="w-4 h-4" />
                    <h4 className="text-sm font-bold uppercase tracking-wider">{t.healthSafety}</h4>
                  </div>
                  <TextArea 
                    label={t.medicalConditions} 
                    placeholder={t.listHealthIssues}
                    value={profile.medicalConditions}
                    onChange={(e) => setProfile({ ...profile, medicalConditions: e.target.value })}
                  />
                  <TextArea 
                    label={t.medications} 
                    placeholder={t.listMedications}
                    value={profile.medications}
                    onChange={(e) => setProfile({ ...profile, medications: e.target.value })}
                  />
                  <TextArea 
                    label={t.availableEquipment} 
                    placeholder={t.equipmentPlaceholder}
                    value={profile.availableEquipment}
                    onChange={(e) => setProfile({ ...profile, availableEquipment: e.target.value })}
                  />
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                    <p className="text-xs text-red-400 leading-relaxed">
                      <strong>{isRtl ? 'إخلاء مسؤولية:' : 'DISCLAIMER:'}</strong> {t.disclaimer}
                    </p>
                  </div>
                </div>

                <div className="pt-4">
                  <p className="text-xs text-[#888780] text-center">
                    {t.profileDataUsage}
                  </p>
                </div>
              </Card>

              <Card title={t.dangerZone} className="border-red-500/20 bg-red-500/5">
                <p className="text-sm text-[#888780] mb-4">{t.resetWarning}</p>
                <Button 
                  variant="danger" 
                  onClick={() => {
                    if (confirm(t.confirmReset)) {
                      localStorage.removeItem(STORAGE_KEY);
                      window.location.reload();
                    }
                  }}
                  className="w-full"
                >
                  {t.resetAllData}
                </Button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

