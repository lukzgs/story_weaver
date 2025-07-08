'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';

const FontShowcase = ({ title, headlineFont, bodyFont }: { title: string, headlineFont: string, bodyFont: string }) => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className={`${headlineFont} text-3xl`}>{title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <h3 className={`${headlineFont} text-2xl`}>The Storyteller's Prompt</h3>
                    <p className={`${bodyFont} text-lg text-muted-foreground`}>
                        This is the main body text. It demonstrates how paragraphs and other interface elements will look. The quick brown fox jumps over the lazy dog.
                    </p>
                </div>
                <div className={`${bodyFont} flex gap-2`}>
                    <Button>Create Game</Button>
                    <Button variant="secondary">Join Game</Button>
                </div>
            </CardContent>
        </Card>
    );
};

export default function FontDemoPage() {
    return (
        <main className="min-h-screen bg-background p-8">
            <div className="max-w-4xl mx-auto">
                <Link href="/" className="inline-flex items-center gap-2 mb-8 text-primary hover:underline">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Home
                </Link>

                <div className="text-center mb-12">
                    <h1 className="font-headline text-5xl font-bold text-primary">Font Showcase</h1>
                    <p className="text-muted-foreground mt-2">The current font combination is Merriweather & PT Sans.</p>
                </div>

                <div className="space-y-12">
                    <FontShowcase 
                        title="Current: Merriweather & PT Sans"
                        headlineFont="font-headline"
                        bodyFont="font-body"
                    />

                    <FontShowcase 
                        title="Alternative: Playfair Display & PT Sans (Previous)"
                        headlineFont="font-playfair-display"
                        bodyFont="font-body"
                    />

                    <FontShowcase 
                        title="Alternative: Lora & Lato"
                        headlineFont="font-lora"
                        bodyFont="font-lato"
                    />

                    <FontShowcase 
                        title="Alternative: Cormorant Garamond & Montserrat"
                        headlineFont="font-cormorant-garamond"
                        bodyFont="font-montserrat"
                    />
                </div>
            </div>
        </main>
    );
}
