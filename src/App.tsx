import { lazy, Suspense, useState } from 'react';
import { BackgroundJourney } from './components/BackgroundJourney';
import { ContactFooter } from './components/ContactFooter';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { JarvisWidget } from './components/JarvisWidget';
import { Navbar } from './components/Navbar';
import { NeuralCanvas } from './components/NeuralCanvas';
import { ProfileAndExperience } from './components/ProfileAndExperience';
import { ProjectsShowcase } from './components/ProjectsShowcase';
import type { ProjectItem } from './data/portfolioData';

const ProjectModal = lazy(() =>
  import('./components/ProjectModal').then((m) => ({ default: m.ProjectModal }))
);
const ResponseMessenger = lazy(() =>
  import('./components/ResponseMessenger').then((m) => ({
    default: m.ResponseMessenger,
  }))
);

export default function App() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [jarvisOpen, setJarvisOpen] = useState(false);

  return (
    <>
      <NeuralCanvas />
      <Navbar />

      <main>
        <HeroSection onOpenJarvis={() => setJarvisOpen(true)} />
        <ProfileAndExperience />
        <ProjectsShowcase onSelectProject={setSelectedProject} />
        <BackgroundJourney />
        <ErrorBoundary>
          <Suspense
            fallback={
              <section
                id="response"
                className="relative z-[2] mx-auto max-w-[1160px] scroll-mt-24 px-4 pt-20 pb-16 sm:px-7 sm:py-24"
              >
                <div className="glass-panel flex min-h-[380px] items-center justify-center p-10 text-sm text-[#5f6878]">
                  Loading encrypted messenger…
                </div>
              </section>
            }
          >
            <ResponseMessenger />
          </Suspense>
        </ErrorBoundary>
        <ContactFooter />
      </main>

      {selectedProject && (
        <Suspense fallback={null}>
          <ProjectModal
            project={selectedProject}
            onClose={() => setSelectedProject(null)}
          />
        </Suspense>
      )}

      <JarvisWidget
        isOpen={jarvisOpen}
        onToggle={() => setJarvisOpen((prev) => !prev)}
        onClose={() => setJarvisOpen(false)}
      />
    </>
  );
}
