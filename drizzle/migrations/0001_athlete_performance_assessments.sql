CREATE TABLE public.performance_assessments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 athlete_id uuid NOT NULL REFERENCES public.athletes(id),
 coach_id uuid REFERENCES public.coaches(id),
 assessed_on date NOT NULL DEFAULT CURRENT_DATE,
 technical_assessment text NOT NULL CHECK (length(trim(technical_assessment)) BETWEEN 1 AND 5000),
 training_performance text NOT NULL CHECK (length(trim(training_performance)) BETWEEN 1 AND 5000),
 physical_development text NOT NULL CHECK (length(trim(physical_development)) BETWEEN 1 AND 5000),
 strengths text NOT NULL CHECK (length(trim(strengths)) BETWEEN 1 AND 5000),
 improvement_areas text NOT NULL CHECK (length(trim(improvement_areas)) BETWEEN 1 AND 5000),
 coach_evaluation text NOT NULL CHECK (length(trim(coach_evaluation)) BETWEEN 1 AND 5000),
 milestone text CHECK (milestone IS NULL OR length(milestone) <= 5000),
 created_by uuid NOT NULL DEFAULT auth.uid(),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.performance_assessments TO authenticated;
GRANT ALL ON public.performance_assessments TO service_role;
ALTER TABLE public.performance_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active administrators manage assessments" ON public.performance_assessments FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin') AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active'))
WITH CHECK (public.has_role(auth.uid(), 'admin') AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active'));
CREATE POLICY "Assigned members read assessments" ON public.performance_assessments FOR SELECT TO authenticated
USING (public.can_see_athlete(athlete_id) AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active') AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid()));
CREATE POLICY "Assigned coaches create assessments" ON public.performance_assessments FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'coach') AND created_by=auth.uid() AND coach_id=public.my_coach_id() AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active') AND EXISTS (SELECT 1 FROM public.athletes WHERE id=athlete_id AND coach_id=public.my_coach_id()));
CREATE POLICY "Assigned coaches edit own assessments" ON public.performance_assessments FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'coach') AND created_by=auth.uid() AND coach_id=public.my_coach_id() AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active') AND EXISTS (SELECT 1 FROM public.athletes WHERE id=athlete_id AND coach_id=public.my_coach_id()))
WITH CHECK (public.has_role(auth.uid(), 'coach') AND created_by=auth.uid() AND coach_id=public.my_coach_id() AND EXISTS (SELECT 1 FROM public.profiles WHERE id=auth.uid() AND status='active') AND EXISTS (SELECT 1 FROM public.athletes WHERE id=athlete_id AND coach_id=public.my_coach_id()));
CREATE INDEX performance_assessments_athlete_date ON public.performance_assessments(athlete_id, assessed_on DESC);
CREATE FUNCTION public.preserve_assessment_history() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NEW.athlete_id IS DISTINCT FROM OLD.athlete_id OR NEW.created_by IS DISTINCT FROM OLD.created_by OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
  RAISE EXCEPTION 'Assessment athlete and authorship cannot be changed';
 END IF;
 NEW.updated_at=now();
 RETURN NEW;
END;
$$;
CREATE TRIGGER preserve_assessment_history BEFORE UPDATE ON public.performance_assessments FOR EACH ROW EXECUTE FUNCTION public.preserve_assessment_history();