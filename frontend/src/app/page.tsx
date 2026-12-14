'use client';

import { useRef, useState } from 'react';

type AnalysisResult = {
  skills: string[];
  missing_skills: string[];
  readiness_score: number;
  roadmap: string[];
};

const DEFAULT_API_URL = 'http://127.0.0.1:8000/analyze';

function getReadinessBadge(score: number) {
  if (score >= 80) {
    return {
      label: 'Strong match',
      classes: 'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200',
    };
  }
  if (score >= 50) {
    return {
      label: 'Moderate match',
      classes: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-200',
    };
  }
  return {
    label: 'Needs work',
    classes: 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200',
  };
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ file?: boolean; jobDescription?: boolean }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const jobDescriptionRef = useRef<HTMLTextAreaElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    if (selected) {
      setFieldErrors((prev) => ({ ...prev, file: false }));
      setError(null);
    }
  };

  const handleJobDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setJobDescription(value);
    if (value.trim()) {
      setFieldErrors((prev) => ({ ...prev, jobDescription: false }));
      setError(null);
    }
  };

  const handleAnalyze = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const missingFile = !file;
    const missingJobDescription = !jobDescription.trim();

    if (missingFile || missingJobDescription) {
      setFieldErrors({ file: missingFile, jobDescription: missingJobDescription });
      setError('Please provide both a PDF resume and a job description.');
      if (missingFile) {
        fileInputRef.current?.focus();
      } else {
        jobDescriptionRef.current?.focus();
      }
      return;
    }

    setLoading(true);
    setError(null);
    setFieldErrors({});
    setResult(null);

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('job_description', jobDescription.trim());

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { detail?: string };
        const errorMessage = errData.detail || `Server error: ${response.status} ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const data: AnalysisResult = await response.json();
      setResult(data);
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message === 'Failed to fetch') {
        setError(
          'Network error: Could not reach the backend server. Ensure the FastAPI server is running and accessible.'
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred while communicating with the server.');
      }
    } finally {
      setLoading(false);
    }
  };

  const badge = result ? getReadinessBadge(result.readiness_score) : null;

  return (
    <main className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-50 sm:text-5xl">
            SkillGraph AI
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
            Upload your resume and a job description to identify skill gaps and generate a learning roadmap.
          </p>
        </header>

        <section className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-sm rounded-lg mb-8">
          <form onSubmit={handleAnalyze} noValidate className="px-4 py-5 sm:p-6 space-y-6">
            <div>
              <label
                htmlFor="resume"
                className="block text-sm font-medium text-gray-800 dark:text-gray-200 mb-1.5"
              >
                Upload Resume (PDF) <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                ref={fileInputRef}
                type="file"
                id="resume"
                name="resume"
                accept=".pdf,application/pdf"
                required
                aria-required="true"
                aria-invalid={fieldErrors.file ? 'true' : undefined}
                aria-describedby="resume-help"
                onChange={handleFileChange}
                className="block w-full min-h-12 text-base text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-800 dark:file:bg-blue-950 dark:file:text-blue-200 hover:file:bg-blue-100 dark:hover:file:bg-blue-900 border border-gray-500 dark:border-gray-400 rounded-md p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              />
              <p id="resume-help" className="mt-1.5 text-xs text-gray-600 dark:text-gray-400">
                Select a text-based PDF resume file.
              </p>
            </div>

            <div>
              <label
                htmlFor="job-description"
                className="block text-sm font-medium text-gray-800 dark:text-gray-200 mb-1.5"
              >
                Job Description <span aria-hidden="true" className="text-red-600 dark:text-red-400">*</span>
              </label>
              <textarea
                ref={jobDescriptionRef}
                id="job-description"
                name="job_description"
                rows={6}
                required
                aria-required="true"
                aria-invalid={fieldErrors.jobDescription ? 'true' : undefined}
                value={jobDescription}
                onChange={handleJobDescriptionChange}
                className="block w-full text-base text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-800 placeholder:text-gray-500 dark:placeholder:text-gray-400 border border-gray-500 dark:border-gray-400 rounded-md p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                placeholder="Paste the job description here..."
              />
            </div>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-md bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-700 p-4"
              >
                <p className="text-sm font-medium text-red-900 dark:text-red-200">
                  <span aria-hidden="true">Error: </span>
                  {error}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 flex justify-center items-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Analyzing...' : 'Analyze Resume'}
            </button>
          </form>
        </section>

        {result && badge && (
          <section
            aria-live="polite"
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-sm rounded-lg overflow-hidden"
          >
            <div className="px-4 py-5 sm:px-6 bg-blue-50 dark:bg-blue-950/40 border-b border-gray-200 dark:border-gray-700 flex flex-wrap gap-3 justify-between items-center">
              <h2 className="text-lg leading-6 font-semibold text-gray-900 dark:text-gray-50">
                Analysis Results
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-700 dark:text-gray-300">Readiness Score:</span>
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${badge.classes}`}>
                  {result.readiness_score}% ({badge.label})
                </span>
              </div>
            </div>
            <div className="px-4 py-5 sm:p-0">
              <dl className="divide-y divide-gray-200 dark:divide-gray-700">
                <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-700 dark:text-gray-300">Skills Found</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100 sm:mt-0 sm:col-span-2">
                    <div className="flex flex-wrap gap-2">
                      {result.skills.length > 0 ? (
                        result.skills.map((skill, index) => (
                          <span
                            key={`${skill}-${index}`}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-200"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span>None identified</span>
                      )}
                    </div>
                  </dd>
                </div>
                <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-700 dark:text-gray-300">Missing Skills</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100 sm:mt-0 sm:col-span-2">
                    <div className="flex flex-wrap gap-2">
                      {result.missing_skills.length > 0 ? (
                        result.missing_skills.map((skill, index) => (
                          <span
                            key={`${skill}-${index}`}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-md text-sm font-medium bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span>None identified</span>
                      )}
                    </div>
                  </dd>
                </div>
                <div className="py-4 sm:py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                  <dt className="text-sm font-medium text-gray-700 dark:text-gray-300">Learning Roadmap</dt>
                  <dd className="mt-1 text-sm text-gray-900 dark:text-gray-100 sm:mt-0 sm:col-span-2">
                    <ol className="border border-gray-200 dark:border-gray-700 rounded-md divide-y divide-gray-200 dark:divide-gray-700">
                      {result.roadmap.length > 0 ? (
                        result.roadmap.map((step, index) => (
                          <li key={index} className="px-4 py-3 flex items-start gap-2 text-sm">
                            <span className="shrink-0 font-bold text-blue-700 dark:text-blue-400">
                              {index + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))
                      ) : (
                        <li className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          No steps suggested
                        </li>
                      )}
                    </ol>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
