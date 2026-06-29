/**
 * CJP App — Petition Store (Zustand)
 *
 * Manages petitions and signature collection.
 */

import { create } from 'zustand';
import type { Petition, PetitionSignature } from '../shared/types';

interface PetitionState {
  petitions: Petition[];
  isLoading: boolean;
  error: string | null;
}

interface PetitionActions {
  setPetitions: (petitions: Petition[]) => void;
  addPetition: (petition: Petition) => void;
  signPetition: (petitionId: string, signature: PetitionSignature) => void;
}

type PetitionStore = PetitionState & PetitionActions;

export const usePetitionStore = create<PetitionStore>((set) => ({
  petitions: [],
  isLoading: false,
  error: null,

  setPetitions: (petitions) =>
    set({ petitions, isLoading: false, error: null }),

  addPetition: (petition) =>
    set((state) => ({ petitions: [petition, ...state.petitions] })),

  signPetition: (petitionId, signature) =>
    set((state) => ({
      petitions: state.petitions.map((p) => {
        if (p.id !== petitionId) return p;
        // Prevent duplicate signatures from the same user
        const alreadySigned = p.signatures.some(
          (s) => s.userId === signature.userId,
        );
        if (alreadySigned) return p;
        return { ...p, signatures: [...p.signatures, signature] };
      }),
    })),
}));

export default usePetitionStore;
