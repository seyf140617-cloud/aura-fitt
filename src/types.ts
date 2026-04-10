export interface Exercise {
  id: string;
  name: string;
  sets: Set[];
}

export interface Set {
  reps: number;
  weight: number;
}

export interface Workout {
  id: string;
  date: string;
  exercises: Exercise[];
  notes?: string;
}

export interface Food {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
}

export interface LoggedFood extends Food {
  logId: string;
  servings: number;
  timestamp: string;
}

export interface NutritionGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  name: string;
  gender: 'male' | 'female' | 'other';
  age: number;
  weight: number;
  height: number;
  goal: string;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  medicalConditions?: string;
  medications?: string;
  availableEquipment?: string;
  language: 'en' | 'ar';
  mood?: 'energetic' | 'tired' | 'stressed' | 'normal' | 'sore';
}

export interface TrainingPlan {
  name: string;
  description: string;
  days: {
    day: string;
    exercises: {
      name: string;
      sets: string;
      reps: string;
      notes?: string;
    }[];
  }[];
}
