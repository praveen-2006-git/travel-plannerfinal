import React from 'react';

export default function DemoPage() {
  return (
    <section className="min-h-screen flex items-center justify-center bg-white py-12">
      <div className="w-full max-w-5xl px-6">
        <button onClick={() => window.location.hash = '#/'} className="text-sm text-blue-600 mb-4">← Back to Home</button>
        <div className="bg-gray-100 rounded-lg overflow-hidden shadow">
          <div className="relative" style={{paddingTop: '56.25%'}}>
            <iframe 
              className="absolute inset-0 w-full h-full" 
              src="https://www.youtube.com/embed/9oZVMcF55tQ" 
              title="Demo video" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
              allowFullScreen
            ></iframe>
          </div>
        </div>
      </div>
    </section>
  );
}