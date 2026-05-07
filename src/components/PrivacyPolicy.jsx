import React from 'react'

export default function PrivacyPolicy() {
  return (
    <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
      <h2 className="text-lg font-semibold mb-3">Privacy Policy</h2>
      <p className="text-sm text-gray-700 mb-4">
        Your privacy is important to us. This policy explains how we collect, use, and protect your data while using the investment portal.
      </p>
      <h3 className="text-sm font-semibold mb-2">Data Collection</h3>
      <ul className="list-disc pl-5 text-sm text-gray-700 mb-4">
        <li>Account information, transaction data, and portfolio holdings may be collected through authenticated sessions.</li>
        <li>Usage data and error reporting are used to improve the product and reliability.</li>
      </ul>
      <h3 className="text-sm font-semibold mb-2">Data Usage</h3>
      <p className="text-sm text-gray-700 mb-4">We use collected data to provide, maintain, and improve our services, to protect our users, and to comply with legal obligations.</p>
      <h3 className="text-sm font-semibold mb-2">User Rights</h3>
      <p className="text-sm text-gray-700">You can request access, correction, or deletion of your personal data where applicable by contacting support.</p>
    </div>
  )
}
