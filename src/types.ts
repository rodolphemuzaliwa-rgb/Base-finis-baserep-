export type UserRole = 'admin' | 'federal';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  province?: string;
  federation?: string;
}

export interface AgricultureDetails {
  cultureType: string;
  area: number;
  soilType: string;
  waterAccess: string;
  culturePeriod: string;
  roadAccess: string;
  cooperativeExists: boolean;
  localTransformation: string;
}

export interface Opportunity {
  id: string;
  authorUid: string;
  authorName: string;
  authorPhone: string;
  authorFunction: string;
  province: string;
  territory: string;
  federation: string;
  name: string;
  category: 'Opportunité rapide' | 'Opportunité industrielle / transformation' | 'Opportunité stratégique';
  sector: string;
  description: string;
  resources: string;
  products: string;
  location: string;
  exploitationLevel: 'Non exploité' | 'Faiblement exploité' | 'Moyennement exploité' | 'Très exploité';
  agricultureDetails?: AgricultureDetails;
  marketPotential: string;
  peopleInvolved: number;
  difficulties: string;
  investmentNeeds: string;
  jobCreation: boolean;
  estimatedJobs: number;
  organizationType: string;
  observations: string;
  photoUrl?: string;
  docUrl?: string;
  createdAt: string;
}
