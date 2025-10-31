import React, { useState, useCallback } from 'react';
import { generateDiscoveryDocument } from '../services/geminiService';
import Button from './common/Button';
import Spinner from './common/Spinner';
import { VolumeIcon } from './icons';

const initialFormData = {
  caseName: '',
  caseNumber: '',
  discoveryType: 'Form Interrogatories',
  requests: '',
  landlordRequests: '',
  responsiveDocuments: '',
  pastedDocumentText: '',
  objections: {
    privacy: false,
    relevance: false,
    burden: false,
    details: '',
  },
};

const DiscoveryWorkflow: React.FC = () => {
  const [step, setStep] = useState(1);
  const [workflowType, setWorkflowType] = useState<'propounding' | 'responding' | null>(null);
  const [formData, setFormData] = useState(initialFormData);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [generatedDoc, setGeneratedDoc] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setUploadedFiles(Array.from(e.target.files));
    }
  };

  const handleObjectionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, objections: { ...prev.objections, [name]: checked }}));
  };
  
  const handleSelectWorkflow = (type: 'propounding' | 'responding') => {
    setWorkflowType(type);
    setStep(2);
  };
  
  const resetWorkflow = () => {
      setStep(1);
      setWorkflowType(null);
      setFormData(initialFormData);
      setUploadedFiles([]);
      setGeneratedDoc('');
      setIsLoading(false);
      setIsCopied(false);
  };

  const buildPrompt = () => {
    if (workflowType === 'propounding') {
      return `
        Generate a formal California discovery document based on these details:
        - Action: Propounding Discovery
        - Document Type: ${formData.discoveryType}
        - Case Information:
          - Case Name: ${formData.caseName}
          - Case Number: ${formData.caseNumber}
        - Specific Requests to Propound:
          ${formData.requests}

        Ensure the document is compliant with the California Code of Civil Procedure and includes a formal title, introductory paragraph, definitions, instructions, the specific requests, and a placeholder for verification under penalty of perjury.
      `;
    } else { // responding
      return `
        Generate a formal response to a discovery request in a California tenant-landlord case based on these details:
        - Action: Responding to Discovery
        - Case Information:
          - Case Name: ${formData.caseName}
          - Case Number: ${formData.caseNumber}
        - Landlord's Requests (Summary): 
          ${formData.landlordRequests}
        - User's Objections:
          - Privacy Concerns: ${formData.objections.privacy}
          - Relevance Concerns: ${formData.objections.relevance}
          - Burden/Harassment Concerns: ${formData.objections.burden}
          - Objection Details: ${formData.objections.details}
        - Documents User Will Provide:
          ${formData.responsiveDocuments}
        - Relevant text from user's documents:
          ${formData.pastedDocumentText || 'No text provided.'}

        Draft a formal response document. For each objection checked, provide standard California legal language (citing CCP where appropriate). Conclude with the list of documents being produced and a placeholder for verification under penalty of perjury.
      `;
    }
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setGeneratedDoc('');
    const prompt = buildPrompt();
    try {
      const doc = await generateDiscoveryDocument(prompt);
      setGeneratedDoc(doc);
      setStep(step + 1); // Move to final step
    } catch (error) {
      console.error('Error generating document:', error);
      setGeneratedDoc('Failed to generate document. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDownload = () => {
      const blob = new Blob([generatedDoc], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${workflowType}_discovery_DRAFT.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
      navigator.clipboard.writeText(generatedDoc).then(() => {
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000);
      });
  };

  const renderContent = () => {
    if (isLoading) return <Spinner />;

    // Step 1: Choose Workflow
    if (step === 1) {
      return (
        <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">What would you like to do?</h2>
            <p className="mb-8 text-slate-600 dark:text-slate-400">Choose whether you are sending requests to your landlord or responding to their requests.</p>
            <div className="flex flex-col md:flex-row gap-4 justify-center">
                <Button onClick={() => handleSelectWorkflow('propounding')} className="py-4 px-8 text-lg">Create New Discovery Requests</Button>
                <Button onClick={() => handleSelectWorkflow('responding')} className="py-4 px-8 text-lg">Respond to Landlord's Requests</Button>
            </div>
        </div>
      );
    }
    
    // Final Step: View, Download, Copy
    if ((workflowType === 'propounding' && step === 6) || (workflowType === 'responding' && step === 6)) {
      return (
          <div>
            <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Generated Document</h2>
            <div className="prose prose-slate dark:prose-invert max-w-none p-6 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md">
              <pre className="whitespace-pre-wrap font-sans text-sm">{generatedDoc}</pre>
            </div>
             <div className="flex flex-wrap gap-4 mt-6">
                <Button onClick={resetWorkflow} variant="secondary">Start Over</Button>
                <Button onClick={handleCopy}>{isCopied ? 'Copied!' : 'Copy to Clipboard'}</Button>
                <Button onClick={handleDownload}>Download as .txt</Button>
             </div>
          </div>
      );
    }

    const currentStepInfo = (
        <div className="mb-8 border-b border-slate-200 dark:border-slate-700 pb-4">
            <p className="text-sm font-semibold text-primary-600 dark:text-primary-400 uppercase">
                {workflowType === 'propounding' ? 'Propounding Requests' : 'Responding to Requests'} - Step {step} of 6
            </p>
        </div>
    );
    
    const navButtons = (
        <div className="flex gap-4 mt-6">
            {step > 2 && <Button onClick={() => setStep(step - 1)} variant="secondary">Back</Button>}
            {step === 1 && <Button onClick={resetWorkflow} variant="secondary">Back</Button>}
            <Button onClick={() => setStep(step + 1)}>Next Step</Button>
        </div>
    );
    
    const reviewAndGenerateButtons = (
        <div className="flex gap-4 mt-6">
            <Button onClick={() => setStep(step - 1)} variant="secondary">Back</Button>
            <Button onClick={handleGenerate} isLoading={isLoading}>Generate Document</Button>
        </div>
    );

    // Common Step 2
    if (step === 2) {
      return (
        <div>
            {currentStepInfo}
            <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Case Information</h2>
            <p className="mb-6 text-slate-600 dark:text-slate-400">Enter the basic details of your court case.</p>
            <div className="space-y-4">
                <input type="text" name="caseName" value={formData.caseName} onChange={handleInputChange} placeholder="Plaintiff vs. Defendant Name" className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md"/>
                <input type="text" name="caseNumber" value={formData.caseNumber} onChange={handleInputChange} placeholder="Case Number" className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md"/>
            </div>
            <div className="flex gap-4 mt-6">
                <Button onClick={resetWorkflow} variant="secondary">Back</Button>
                <Button onClick={() => setStep(step + 1)}>Next Step</Button>
            </div>
        </div>
      )
    }

    if (workflowType === 'propounding') {
        switch(step) {
            case 3: // Select doc type
              return (
                <div>
                    {currentStepInfo}
                    <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Type of Request</h2>
                    <p className="mb-6 text-slate-600 dark:text-slate-400">What kind of discovery are you sending?</p>
                     <select name="discoveryType" value={formData.discoveryType} onChange={(e) => setFormData(p => ({...p, discoveryType: e.target.value}))} className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md">
                        <option>Form Interrogatories</option>
                        <option>Special Interrogatories</option>
                        <option>Request for Production of Documents</option>
                        <option>Request for Admission</option>
                     </select>
                    {navButtons}
                </div>
              )
            case 4: // Draft requests
              return (
                 <div>
                    {currentStepInfo}
                    <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Draft Your Requests</h2>
                    <p className="mb-6 text-slate-600 dark:text-slate-400">List the specific questions you want to ask or documents you want to request. Number each one.</p>
                    <textarea name="requests" value={formData.requests} onChange={handleInputChange} rows={12} placeholder="e.g., 1. Identify all persons who inspected the premises..." className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md"/>
                    {navButtons}
                </div>
              )
            case 5: // Review & Generate
              return (
                <div>
                    {currentStepInfo}
                    <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Review & Generate</h2>
                    <p className="mb-6 text-slate-600 dark:text-slate-400">Please confirm the information below before generating your document.</p>
                    <div className="space-y-4 text-sm p-4 bg-slate-100 dark:bg-slate-900/50 rounded-md">
                        <p><strong>Case Name:</strong> {formData.caseName || 'Not provided'}</p>
                        <p><strong>Case Number:</strong> {formData.caseNumber || 'Not provided'}</p>
                        <p><strong>Document Type:</strong> {formData.discoveryType}</p>
                        <div><strong>Requests:</strong><pre className="whitespace-pre-wrap font-sans mt-2">{formData.requests || 'No requests entered.'}</pre></div>
                    </div>
                    {reviewAndGenerateButtons}
                </div>
              )
        }
    }
    
    if (workflowType === 'responding') {
        switch(step) {
            case 3: // Landlord requests
                return (
                    <div>
                        {currentStepInfo}
                        <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Landlord's Requests & Your Responses</h2>
                        <p className="mb-6 text-slate-600 dark:text-slate-400">Summarize the requests your landlord sent you, and list the documents you plan to provide.</p>
                        <div className="space-y-4">
                            <textarea name="landlordRequests" value={formData.landlordRequests} onChange={handleInputChange} rows={6} placeholder="Summarize landlord's requests here..." className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md" />
                            <textarea name="responsiveDocuments" value={formData.responsiveDocuments} onChange={handleInputChange} rows={6} placeholder="List documents you will provide..." className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md" />
                        </div>
                        <div className="mt-6">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Upload Supporting Documents (Optional)</label>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Upload PDF/DOCX files for your reference. Then, copy and paste any relevant text into the box below to provide context to the AI.</p>
                            <input type="file" multiple onChange={handleFileChange} accept=".pdf,.doc,.docx,.txt" className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"/>
                            {uploadedFiles.length > 0 && (
                                <ul className="list-disc list-inside mt-2 text-sm text-slate-600 dark:text-slate-400">
                                    {uploadedFiles.map(file => <li key={file.name}>{file.name}</li>)}
                                </ul>
                            )}
                        </div>
                        <div className="mt-4">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Paste Relevant Text from Documents</label>
                            <textarea name="pastedDocumentText" value={formData.pastedDocumentText} onChange={handleInputChange} rows={8} placeholder="Copy and paste text from your lease, notices, or other documents here..." className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md" />
                        </div>
                        {navButtons}
                    </div>
                )
            case 4: // Objections
                return (
                    <div>
                        {currentStepInfo}
                        <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">State Your Objections</h2>
                        <p className="mb-6 text-slate-600 dark:text-slate-400">Select any legal objections that apply to the landlord's requests.</p>
                        <div className="space-y-3">
                            <label className="flex items-center"><input type="checkbox" name="privacy" checked={formData.objections.privacy} onChange={handleObjectionChange} className="h-4 w-4 rounded" /> <span className="ml-2">Invades my privacy</span></label>
                            <label className="flex items-center"><input type="checkbox" name="relevance" checked={formData.objections.relevance} onChange={handleObjectionChange} className="h-4 w-4 rounded" /> <span className="ml-2">Not relevant to the case</span></label>
                            <label className="flex items-center"><input type="checkbox" name="burden" checked={formData.objections.burden} onChange={handleObjectionChange} className="h-4 w-4 rounded" /> <span className="ml-2">Overly burdensome or harassing</span></label>
                        </div>
                        <textarea name="details" value={formData.objections.details} onChange={(e) => setFormData(p => ({...p, objections: {...p.objections, details: e.target.value}}))} rows={4} placeholder="Provide more details about your objections here (optional)..." className="w-full mt-4 p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md" />
                        {navButtons}
                    </div>
                )
            case 5: // Review & Generate
              return (
                <div>
                    {currentStepInfo}
                    <h2 className="text-2xl font-semibold mb-4 text-slate-900 dark:text-white">Review & Generate</h2>
                    <p className="mb-6 text-slate-600 dark:text-slate-400">Please confirm the information below before generating your response document.</p>
                    <div className="space-y-4 text-sm p-4 bg-slate-100 dark:bg-slate-900/50 rounded-md">
                        <p><strong>Case Name:</strong> {formData.caseName || 'Not provided'}</p>
                        <p><strong>Case Number:</strong> {formData.caseNumber || 'Not provided'}</p>
                        <div><strong>Landlord's Requests:</strong><pre className="whitespace-pre-wrap font-sans mt-2">{formData.landlordRequests || 'Not provided.'}</pre></div>
                        <div><strong>Your Responses:</strong><pre className="whitespace-pre-wrap font-sans mt-2">{formData.responsiveDocuments || 'None.'}</pre></div>
                        <p><strong>Objections:</strong> {Object.entries(formData.objections).filter(([k,v])=>k !== 'details' && v).map(([k])=>k).join(', ') || 'None'}</p>
                        <div><strong>Pasted Document Text:</strong><pre className="whitespace-pre-wrap font-sans mt-2">{formData.pastedDocumentText || 'None.'}</pre></div>
                    </div>
                    {reviewAndGenerateButtons}
                </div>
              )
        }
    }

    return <div>Something went wrong. <Button onClick={resetWorkflow}>Start Over</Button></div>;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2 text-slate-900 dark:text-white">Discovery Workflow Assistant</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-8">A guided tool to help you draft and respond to legal discovery in your case.</p>
      
      <div className="bg-white dark:bg-slate-800/50 p-6 sm:p-8 rounded-lg shadow-md min-h-[400px]">
        <div key={`${step}-${workflowType}`} className="animate-fadeIn">
            {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default DiscoveryWorkflow;