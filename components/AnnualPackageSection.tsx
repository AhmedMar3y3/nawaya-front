
import React from 'react';
import { GiftIcon } from './icons';

interface AnnualPackageSectionProps {
    onBuildPackage: () => void;
}

const AnnualPackageSection: React.FC<AnnualPackageSectionProps> = ({ onBuildPackage }) => {
    return <section className="nawaya-annual-promo">
        <div className="nawaya-annual-promo-copy">
            <h2>باقة دكتور هوب السنوية</h2>
            <p>اختاري الورش المسجلة التي تناسبك واجمعيها في باقة واحدة لعام كامل.</p>
        </div>
        <button type="button" className="bg-theme-gradient-btn nawaya-home-cta" onClick={onBuildPackage}>
            <GiftIcon className="h-6 w-6" /> صممي باقتك
        </button>
    </section>;
};

export default AnnualPackageSection;
