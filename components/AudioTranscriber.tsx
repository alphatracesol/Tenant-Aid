
import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: Removed LiveSession from import as it is not an exported member.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import Button from './common/Button';
import { encode } from '../utils/audioUtils';

// FIX: Defined the LiveSession interface locally based on its usage in the component, as it is not exported from the library.
interface LiveSession {
    sendRealtimeInput(input: { media: Blob }): void;
    close(): void;
}

const AudioTranscriber: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const currentTranscriptionRef = useRef('');

    const stopRecordingFlow = useCallback(() => {
        setIsRecording(false);
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(console.error);
            audioContextRef.current = null;
        }
    }, []);

    const startRecording = async () => {
        if (isRecording) return;
        
        setError(null);
        setTranscription('');
        currentTranscriptionRef.current = '';
        setIsConnecting(true);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        console.log('Connection opened.');
                        setIsConnecting(false);
                        setIsRecording(true);
                        
                        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
                        scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);

                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            
                            sessionPromiseRef.current?.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(audioContextRef.current.destination);
                    },
                    onmessage: (message: LiveServerMessage) => {
                        if (message.serverContent?.inputTranscription) {
                            const text = message.serverContent.inputTranscription.text;
                            currentTranscriptionRef.current += text;
                            setTranscription(currentTranscriptionRef.current);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Connection error:', e);
                        setError('An error occurred during transcription. Please try again.');
                        stopRecordingFlow();
                    },
                    onclose: () => {
                        console.log('Connection closed.');
                        stopRecordingFlow();
                    },
                },
                config: {
                    inputAudioTranscription: {},
                }
            });

        } catch (err) {
            console.error('Failed to start recording:', err);
            setError('Could not access microphone. Please check your browser permissions.');
            setIsConnecting(false);
        }
    };

    const stopRecording = () => {
        stopRecordingFlow();
    };
    
    useEffect(() => {
        // Cleanup on unmount
        return () => {
            stopRecordingFlow();
        };
    }, [stopRecordingFlow]);

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-3xl font-bold mb-2 text-slate-900 dark:text-white">Audio Transcription</h1>
            <p className="text-slate-600 dark:text-slate-400 mb-8">Record your voice and get a live transcription using Gemini.</p>

            <div className="bg-white dark:bg-slate-800/50 p-8 rounded-lg shadow-md text-center">
                <Button
                    onClick={isRecording ? stopRecording : startRecording}
                    isLoading={isConnecting}
                    variant={isRecording ? 'danger' : 'primary'}
                    className="w-48 h-16 text-lg"
                >
                    {isRecording ? 'Stop Recording' : 'Start Recording'}
                </Button>
                
                {isRecording && <div className="mt-4 text-slate-500 dark:text-slate-400">Recording...</div>}

                <div className="mt-8 text-left">
                    <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:text-white">Transcription:</h2>
                    <div className="w-full min-h-[200px] p-4 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md">
                        <p className="whitespace-pre-wrap">{transcription || 'Your transcribed text will appear here...'}</p>
                    </div>
                </div>

                {error && <p className="text-red-500 mt-4">{error}</p>}
            </div>
        </div>
    );
};

export default AudioTranscriber;