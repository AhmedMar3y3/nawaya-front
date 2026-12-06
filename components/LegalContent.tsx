
import React from 'react';

export const PrivacyPolicyContent = () => (
    <div className="space-y-6 text-right dir-rtl leading-relaxed text-slate-200">
        <div className="border-b border-fuchsia-500/20 pb-4 mb-4">
            <p className="text-fuchsia-200/80 text-sm"><strong>تاريخ آخر تحديث: {new Date().toLocaleDateString('ar-EG')}</strong></p>
            <p className="mt-2">نحن في "نوايا للفعاليات" (يشار إليها بـ "المنصة" أو "نحن") نلتزم بحماية خصوصيتك وضمان أمان بياناتك الشخصية. تشرح سياسة الخصوصية هذه كيفية جمعنا واستخدامنا وحمايتنا لمعلوماتك عند استخدامك لموقعنا وخدماتنا.</p>
        </div>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">1. المعلومات التي نقوم بجمعها</h3>
            <p className="mb-2 text-slate-300">نقوم بجمع أنواع مختلفة من المعلومات لتقديم خدماتنا وتحسينها لك:</p>
            <ul className="list-disc list-inside space-y-2 pr-4 bg-black/20 p-4 rounded-xl border border-fuchsia-500/10">
                <li><strong className="text-white">بيانات الهوية والاتصال:</strong> الاسم الكامل، رقم الهاتف، عنوان البريد الإلكتروني، والدولة (عند إنشاء الحساب أو التواصل معنا).</li>
                <li><strong className="text-white">بيانات المعاملات المالية:</strong> تفاصيل حول المدفوعات من وإلى حسابك وتفاصيل الورش والمنتجات التي اشتريتها. <span className="text-xs text-fuchsia-200/60 block mt-1 mr-4">ملاحظة: نحن لا نقوم بتخزين بيانات بطاقتك الائتمانية الكاملة على خوادمنا. تتم معالجة عمليات الدفع عبر بوابات دفع آمنة ومشفرة ومتوافقة مع معايير PCI-DSS.</span></li>
                <li><strong className="text-white">بيانات التوصيل والشحن:</strong> العنوان الفعلي، المدينة، الرمز البريدي (في حال طلب منتجات مادية من البوتيك).</li>
                <li><strong className="text-white">بيانات فنية وتقنية:</strong> عنوان بروتوكول الإنترنت (IP)، نوع المتصفح وإصداره، إعدادات المنطقة الزمنية، ونظام التشغيل، وذلك لأغراض التحليل والأمان.</li>
                <li><strong className="text-white">بيانات الاستخدام:</strong> معلومات حول كيفية استخدامك للموقع، والورش التي شاهدتها، والتقدم المحرز في الدورات.</li>
            </ul>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">2. كيف نستخدم بياناتك</h3>
            <p className="text-slate-300">نستخدم بياناتك الشخصية للأغراض التالية:</p>
            <ul className="list-disc list-inside space-y-2 pr-4 text-slate-200">
                <li><strong>تقديم الخدمات:</strong> لإنشاء حسابك، وإدارة تسجيلك في الورش، وتمكينك من الوصول للمحتوى المدفوع (المباشر والمسجل).</li>
                <li><strong>إدارة الطلبات:</strong> لمعالجة وتوصيل طلبات البوتيك وإدارة المدفوعات والرسوم.</li>
                <li><strong>التواصل:</strong> لإرسال تأكيدات التسجيل، روابط الدخول (Zoom)، تحديثات الورش، والرد على استفساراتك.</li>
                <li><strong>التحسين والتطوير:</strong> لتحليل بيانات الاستخدام لتحسين تجربة المستخدم وجودة المحتوى المقدم.</li>
                <li><strong>الأمان:</strong> لحماية موقعنا من الاحتيال وسوء الاستخدام.</li>
            </ul>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">3. ملفات تعريف الارتباط (Cookies)</h3>
            <p className="text-slate-300">يستخدم موقعنا ملفات تعريف الارتباط وتقنيات التتبع المماثلة لتتبع النشاط على خدمتنا والاحتفاظ بمعلومات معينة. الكوكيز هي ملفات بها كمية صغيرة من البيانات قد تتضمن معرفًا فريدًا مجهول الهوية.</p>
            <p className="mt-2 text-slate-300">تساعدنا الكوكيز في:</p>
            <ul className="list-disc list-inside space-y-1 pr-4 text-sm text-slate-200">
                <li>تذكر حالة تسجيل الدخول الخاصة بك.</li>
                <li>تذكر محتويات سلة التسوق.</li>
                <li>فهم كيفية تفاعلك مع الموقع لتحسينه.</li>
            </ul>
            <p className="mt-2 text-xs text-fuchsia-200/60">يمكنك رفض جميع ملفات تعريف الارتباط من خلال إعدادات المتصفح، ولكن قد لا تتمكن من استخدام بعض أجزاء خدمتنا.</p>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">4. مشاركة البيانات والإفصاح عنها</h3>
            <p className="text-slate-300">نحن لا نبيع بياناتك الشخصية. قد نشارك بياناتك فقط في الحالات التالية:</p>
            <ul className="list-disc list-inside space-y-2 pr-4 text-slate-200">
                <li><strong>مقدمو الخدمات:</strong> قد نستعين بشركات وأفراد طرف ثالث لتسهيل خدمتنا (مثل شركات الشحن لتوصيل الطلبات، وبوابات الدفع لمعالجة المعاملات). هؤلاء الأطراف الثالثة لديهم حق الوصول إلى بياناتك الشخصية فقط لأداء هذه المهام نيابة عنا وهم ملزمون بعدم الكشف عنها أو استخدامها لأي غرض آخر.</li>
                <li><strong>الامتثال للقوانين:</strong> سنقوم بالكشف عن بياناتك الشخصية إذا كان ذلك مطلوبًا بموجب القانون.</li>
            </ul>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">5. أمن البيانات</h3>
            <p className="text-slate-300">أمان بياناتك مهم بالنسبة لنا. نستخدم تدابير أمنية تقنية وإدارية ملائمة لحماية بياناتك من الوصول غير المصرح به أو التغيير أو الإفصاح أو الإتلاف. يتم تشفير جميع الاتصالات الحساسة عبر الموقع باستخدام تقنية SSL.</p>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">6. حقوقك</h3>
            <p className="text-slate-300">لديك الحق في الوصول إلى بياناتك الشخصية التي نحتفظ بها، وتصحيحها، أو طلب حذفها في ظروف معينة. يمكنك إدارة معظم بياناتك من خلال صفحة "ملفي الشخصي" أو التواصل معنا عبر القنوات المتاحة.</p>
        </section>
    </div>
);

export const TermsContent = () => (
    <div className="space-y-6 text-right dir-rtl leading-relaxed text-slate-200">
        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">1. مقدمة والموافقة على الشروط</h3>
            <p className="text-slate-300">مرحباً بكم في منصة "نوايا للفعاليات". تنظم هذه الشروط والأحكام استخدامك لموقعنا وخدماتنا. من خلال الوصول إلى الموقع أو استخدامه، أو التسجيل في أي ورشة، أو شراء أي منتج، فإنك توافق على الالتزام بهذه الشروط.</p>
        </section>

        <section className="bg-rose-900/20 border border-rose-500/30 p-4 rounded-xl">
            <h3 className="text-lg font-bold text-rose-300 mb-2">2. حقوق الملكية الفكرية والاستخدام (هام جداً)</h3>
            <p className="mb-2 text-rose-100/80">جميع المحتويات والمواد المقدمة في المنصة (بما في ذلك الفيديوهات، التسجيلات الصوتية، المذكرات PDF، النصوص، الشعارات، الصور) هي ملكية فكرية حصرية لـ "نوايا للفعاليات" ومحمية بموجب قوانين حقوق النشر والملكية الفكرية المحلية والدولية.</p>
            <div className="space-y-2 pr-4 font-bold text-white text-sm bg-rose-950/40 p-3 rounded-lg border-r-4 border-rose-500">
                <p>⚠️ يمنع منعاً باتاً:</p>
                <ul className="list-decimal list-inside space-y-1 font-normal text-rose-50">
                    <li>تسجيل الشاشة أو تصويرها أثناء مشاهدة الورش أو البثوث.</li>
                    <li>تحميل الفيديوهات أو المواد الصوتية بأي وسيلة كانت (إلا ما هو متاح للتحميل صراحة كملفات PDF).</li>
                    <li>مشاركة بيانات حسابك (اسم المستخدم وكلمة المرور) مع أي شخص آخر. الحساب شخصي ولا يجوز استخدامه من قبل مجموعات.</li>
                    <li>نسخ أو توزيع أو إعادة بيع أو تأجير أي جزء من المحتوى.</li>
                </ul>
            </div>
            <p className="mt-3 text-rose-300 text-xs font-bold">انتهاك هذا البند يعرض حسابك للإيقاف الفوري والدائم دون استرداد أي مبالغ.</p>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">3. التسجيل والحسابات</h3>
            <ul className="list-disc list-inside space-y-2 pr-4 text-slate-300">
                <li>يجب تقديم معلومات دقيقة وكاملة وحديثة عند إنشاء الحساب.</li>
                <li>أنت مسؤول عن الحفاظ على سرية كلمة المرور الخاصة بحسابك وعن جميع الأنشطة التي تحدث تحته.</li>
                <li>يجب إبلاغنا فوراً عن أي استخدام غير مصرح به لحسابك.</li>
            </ul>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">4. سياسة الدفع</h3>
            <ul className="list-disc list-inside space-y-2 pr-4 text-slate-300">
                <li>جميع الأسعار المعروضة بالدرهم الإماراتي (أو ما يعادله) وتخضع لضريبة القيمة المضافة (VAT) حيثما ينطبق ذلك.</li>
                <li>في حال الدفع عبر التحويل البنكي، لا يتم تفعيل الاشتراك أو شحن المنتج إلا بعد التحقق من وصول المبلغ لحسابنا البنكي وإرسال إيصال التحويل.</li>
            </ul>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">5. سياسة الإلغاء والاسترداد</h3>
            <div className="space-y-4 pr-2 border-r-2 border-fuchsia-500/30 mr-2 bg-white/5 p-4 rounded-xl">
                <div>
                    <strong className="text-white block mb-1 border-b border-white/10 pb-1 w-fit">أ. الورش الحضورية:</strong>
                    <ul className="list-disc list-inside text-sm space-y-1 mt-1 text-slate-300">
                        <li>المقاعد محدودة، وتكاليف القاعة والضيافة تُدفع مسبقاً.</li>
                        <li>قبل الورشة بأكثر من <strong>7 أيام</strong>: يمكن استرجاع المبلغ (مطروحاً منه الرسوم الإدارية ورسوم الدفع).</li>
                        <li>خلال <strong>7 أيام أو أقل</strong> قبل الورشة أو عند عدم الحضور: لا استرجاع للمبلغ، ويمكن نقل المقعد لشخص آخر بإبلاغنا قبل الموعد بـ 24 ساعة.</li>
                        <li>إذا ألغينا الورشة أو غيّرنا موعدها: استرجاع كامل المبلغ أو نقله للموعد الجديد.</li>
                        <li>لطلب الاسترجاع أو نقل المقعد: تواصلي معنا عبر واتساب، ويُنفَّذ الاسترجاع خلال 7 إلى 14 يوم عمل.</li>
                    </ul>
                </div>
                <div>
                    <strong className="text-white block mb-1 border-b border-white/10 pb-1 w-fit">ب. الورش المباشرة عبر الإنترنت:</strong>
                    <ul className="list-disc list-inside text-sm space-y-1 mt-1 text-slate-300">
                        <li>يحق للمشترك استرداد المبلغ كاملاً إذا تم طلب الإلغاء قبل موعد بدء الورشة بـ <strong>7 أيام</strong> على الأقل.</li>
                        <li>لا يمكن استرداد المبلغ خلال الـ 7 أيام التي تسبق الورشة نظراً لحجز المقعد والترتيبات اللوجستية والتكاليف المسبقة.</li>
                    </ul>
                </div>
                <div>
                    <strong className="text-white block mb-1 border-b border-white/10 pb-1 w-fit">ج. الورش المسجلة (المنتجات الرقمية):</strong>
                    <ul className="list-disc list-inside text-sm space-y-1 mt-1 text-slate-300">
                        <li><strong>سياسة الاسترجاع:</strong> نظراً للطبيعة الرقمية للمنتج ووصولكِ الفوري إلى المحتوى، جميع المبيعات نهائية وغير قابلة للاسترداد بعد تفعيل الوصول.</li>
                        <li><strong>آلية التفعيل:</strong> يُفعَّل الوصول تلقائياً وتظهر الورشة في (الملف الشخصي) فور إتمام الدفع وتأكيده.</li>
                        <li><strong>مدة الإتاحة:</strong> تُحدَّد في صفحة كل ورشة، وتبدأ من تاريخ الاشتراك.</li>
                        <li><strong>حقوق الملكية والاستخدام:</strong> الوصول شخصي وغير قابل للمشاركة. يُحظر تماماً نسخ أو تسجيل أو تصوير أو إعادة نشر أي جزء من محتوى الورشة، أو مشاركة بيانات الدخول مع الغير.</li>
                    </ul>
                </div>
                <div>
                    <strong className="text-white block mb-1 border-b border-white/10 pb-1 w-fit">د. الاستشارات الخاصة:</strong>
                    <p className="text-sm mt-1 text-slate-300">يمكن إلغاء أو إعادة جدولة الاستشارة قبل الموعد بـ 48 ساعة. الإلغاء في أقل من 48 ساعة قد يترتب عليه خصم جزء من الرسوم أو كاملها حسب سياسة المدرب.</p>
                </div>
                <div>
                    <strong className="text-white block mb-1 border-b border-white/10 pb-1 w-fit">هـ. منتجات البوتيك:</strong>
                    <p className="text-sm mt-1 text-slate-300">يتم استرجاع أو استبدال المنتجات المادية فقط في حال وجود عيب مصنعي أو تلف أثناء الشحن، وذلك خلال 3 أيام من تاريخ الاستلام، بشرط أن يكون المنتج في حالته الأصلية وبغلافه.</p>
                </div>
            </div>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">6. إخلاء المسؤولية</h3>
            <p className="text-slate-300">جميع المعلومات والمحتويات المقدمة في هذه المنصة والورش التابعة لها هي لأغراض تعليمية وتثقيفية وتطويرية فقط. على الرغم من أننا نسعى جاهدين لتقديم محتوى عالي الجودة ومبني على خبرات عملية، إلا أننا لا نقدم أي ضمانات صريحة أو ضمنية بشأن تحقيق نتائج محددة، حيث أن النجاح يعتمد على قدرات الفرد، واجتهاده، وظروفه الخاصة. تخلي مؤسسة "نوايا للفعاليات" مسؤوليتها القانونية عن أي قرارات يتخذها المشترك أو أي خسائر أو أضرار قد تنشأ عن استخدام المعلومات الواردة في المنصة.</p>
        </section>
    </div>
);

export const ShippingPolicyContent = () => (
    <div className="space-y-6 text-right dir-rtl leading-relaxed text-slate-200">
        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">1. المنتجات الرقمية (الورش والدورات)</h3>
            <div className="bg-black/20 p-4 rounded-xl border border-fuchsia-500/20">
                <p className="mb-2 font-semibold text-white">التسليم الفوري:</p>
                <p className="mb-2 text-sm text-slate-300">لا تتطلب المنتجات الرقمية شحناً مادياً. يتم التسليم إلكترونياً:</p>
                <ul className="list-disc list-inside space-y-1 pr-4 text-sm text-slate-300">
                    <li><strong>الورش المسجلة:</strong> تظهر المواد (الفيديوهات والمرفقات) في صفحة "ملفي الشخصي" فور إتمام الدفع الإلكتروني وتأكيده.</li>
                    <li><strong>الورش المباشرة:</strong> يتم تفعيل الاشتراك وإظهار تفاصيل الدخول وروابط البث (Zoom) في ملفك الشخصي قبل موعد الورشة.</li>
                </ul>
            </div>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">2. منتجات البوتيك (الكتب، المفكرات، الأدوات)</h3>
            <p className="mb-4 text-slate-300">نسعى لإيصال طلباتكم بأسرع وقت ممكن وبأفضل حالة.</p>

            <div className="space-y-4">
                <div>
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> مناطق التوصيل:
                    </h4>
                    <p className="text-sm text-slate-300">نقوم حالياً بالشحن إلى:</p>
                    <ul className="list-disc list-inside pr-4 text-sm mt-1 text-slate-300">
                        <li>كافة مدن <strong>الإمارات العربية المتحدة</strong>.</li>
                        <li>دول <strong>مجلس التعاون الخليجي</strong> (المملكة العربية السعودية، الكويت، البحرين، قطر، سلطنة عمان).</li>
                    </ul>
                </div>

                <div>
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> مدة التجهيز والتوصيل:
                    </h4>
                    <ul className="list-disc list-inside space-y-1 pr-4 text-sm text-slate-300">
                        <li><strong>تجهيز الطلب:</strong> يستغرق تجهيز الطلب وتسليمه لشركة الشحن من 1 إلى 2 يوم عمل.</li>
                        <li><strong>التوصيل داخل الإمارات:</strong> يستغرق عادة من 2 إلى 4 أيام عمل بعد الشحن.</li>
                        <li><strong>التوصيل لدول الخليج:</strong> يستغرق عادة من 5 إلى 10 أيام عمل بعد الشحن.</li>
                    </ul>
                    <p className="text-xs mt-2 text-fuchsia-200/60 border-r-2 border-fuchsia-500/30 pr-2 bg-black/20 p-2 rounded">ملاحظة: قد تتأثر أوقات التوصيل في العطلات الرسمية، المواسم، الظروف الجوية، أو بسبب إجراءات التخليص الجمركي التي تخرج عن إرادتنا.</p>
                </div>

                <div>
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> رسوم الشحن والجمارك:
                    </h4>
                    <ul className="list-disc list-inside space-y-1 pr-4 text-sm text-slate-300">
                        <li><strong>رسوم الشحن:</strong> لا يتم تحصيل رسوم الشحن ضمن السعر الأساسي للمنتجات. تتم إضافة رسوم الشحن بشكل منفصل على السعر الأساسي للطلب عند إتمام عملية الشراء (Checkout) بناءً على وزن الشحنة والوجهة، ويتحملها العميل.</li>
                        <li><strong>الجمارك والضرائب الدولية:</strong> بالنسبة للشحنات خارج دولة الإمارات، قد تفرض دولة المستلم رسوماً جمركية أو ضرائب قيمة مضافة إضافية عند الاستلام. <span className="text-yellow-400 font-bold">هذه الرسوم يتحملها العميل بالكامل</span> وليست ضمن المبلغ المدفوع للمنصة، وهي تخضع لقوانين كل دولة.</li>
                    </ul>
                </div>

                <div>
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> تتبع الشحنة:
                    </h4>
                    <p className="text-sm text-slate-300">بمجرد شحن طلبك، سنقوم بإرسال رسالة نصية أو بريد إلكتروني يحتوي على رقم التتبع ورابط شركة الشحن لمتابعة حالة طلبك خطوة بخطوة.</p>
                </div>

                <div>
                    <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-fuchsia-500"></span> العناوين غير الصحيحة:
                    </h4>
                    <p className="text-sm text-slate-300">يرجى التأكد من دقة العنوان ورقم الهاتف عند الطلب. نحن غير مسؤولين عن الشحنات التي لا تصل بسبب خطأ في العنوان المقدم من العميل. في حال عودة الشحنة إلينا، سيتحمل العميل رسوم إعادة الشحن.</p>
                </div>
            </div>
        </section>
    </div>
);

export const AboutContent = () => (
    <div className="space-y-6 text-right dir-rtl leading-relaxed text-slate-200">
        <section className="text-center mb-8 bg-gradient-to-b from-fuchsia-900/20 to-transparent p-6 rounded-2xl border border-fuchsia-500/10">
            <div className="w-24 h-24 mx-auto bg-white/5 rounded-full flex items-center justify-center mb-4 border-2 border-fuchsia-500/30 shadow-lg shadow-fuchsia-500/20">
                <span className="text-2xl font-black text-fuchsia-400 tracking-widest">NAWAYA</span>
            </div>
            <h2 className="text-2xl font-bold text-white">عن مؤسسة نوايا للفعاليات</h2>
            <p className="text-fuchsia-300 text-sm mt-1">قبس من نور …. وكثيرا من حب وعافيه ….</p>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">من نحن</h3>
            <p className="text-justify text-slate-300">"نوايا للفعاليات" هي منصة رائدة ومؤسسة متخصصة في ادارة الندوات والفعاليات، ورش العمل التطويرية ( مرخصة من التنمية الاقتصاديه بابوظبي - دولة الامارات العربية المتحدة ). تأسست برؤية تهدف إلى تمكين الأفراد من اكتشاف ذواتهم وتطوير مهاراتهم الشخصية والمهنية في بيئة إيجابية ومحفزة.</p>
            <p className="mt-2 text-justify text-slate-300">بقيادة <strong>الدكتورة أمل العتيبي (DRHOPE)</strong>، نسعى لتقديم محتوى ذو جودة عالية يلامس الاحتياجات، يجمع بين العلم الحديث والأصالة، ويقدم أدوات عملية قابلة للتطبيق.</p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/5 p-5 rounded-xl border border-fuchsia-500/10 hover:border-fuchsia-500/30 transition-colors">
                <h4 className="font-bold text-white mb-2 flex items-center gap-2">👁️ رؤيتنا</h4>
                <p className="text-sm text-slate-300">أن نكون الوجهة الأولى والمصدر الموثوق للإلهام والتعلم المستمر في المنطقة، وبناء مجتمع واعٍ ومتمكن.</p>
            </div>
            <div className="bg-white/5 p-5 rounded-xl border border-fuchsia-500/10 hover:border-fuchsia-500/30 transition-colors">
                <h4 className="font-bold text-white mb-2 flex items-center gap-2">🚀 رسالتنا</h4>
                <p className="text-sm text-slate-300">نشر المعرفة، تعزيز الإيجابية، وتقديم أدوات عملية للنجاح في شتى مجالات الحياة من خلال ورش عمل مبتكرة واستشارات متخصصة.</p>
            </div>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">خدماتنا</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                <div className="bg-white/5 p-3 rounded-lg border-r-4 border-sky-500">
                    <strong className="text-white block mb-1">الورش المباشرة:</strong>
                    <p className="text-xs text-slate-400">دورات تفاعلية عبر Zoom أو حضورية في قاعات فندقية مميزة.</p>
                </div>
                <div className="bg-white/5 p-3 rounded-lg border-r-4 border-purple-500">
                    <strong className="text-white block mb-1">الورش المسجلة:</strong>
                    <p className="text-xs text-slate-400">مكتبة متنوعة من الدورات المتاحة للمشاهدة في أي وقت ومن أي مكان.</p>
                </div>
                <div className="bg-white/5 p-3 rounded-lg border-r-4 border-amber-500">
                    <strong className="text-white block mb-1">الاستشارات الخاصة:</strong>
                    <p className="text-xs text-slate-400">جلسات فردية خاصة مع مختصين لتقديم التوجيه والدعم المباشر.</p>
                </div>
                <div className="bg-white/5 p-3 rounded-lg border-r-4 border-pink-500">
                    <strong className="text-white block mb-1">البوتيك:</strong>
                    <p className="text-xs text-slate-400">منتجات مختارة بعناية (كتب، مفكرات، أدوات) تدعم رحلتك التطويرية.</p>
                </div>
            </div>
        </section>

        <section>
            <h3 className="text-lg font-bold text-fuchsia-300 mb-2">تواصل معنا</h3>
            <div className="bg-black/20 p-5 rounded-xl border border-white/10 space-y-4">
                <p className="text-sm text-slate-300">فريق خدمة العملاء جاهز دائماً لمساعدتك والرد على استفساراتك:</p>
                <ul className="space-y-3">
                    <li className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400">
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.886-.001 2.269.654 4.385 1.919 6.335l.341.566-1.125 4.105 4.092-1.085.524.322z"></path></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-white text-sm">الواتساب (الأسرع رداً)</span>
                            <span className="text-xs text-slate-400">اضغط على الأيقونة الخضراء في زاوية الموقع.</span>
                        </div>
                    </li>
                    <li className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-white text-sm">البريد الإلكتروني</span>
                            <span className="text-xs text-slate-400 font-mono">info@nawayaevent.com</span>
                        </div>
                    </li>
                    <li className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        </div>
                        <div>
                            <span className="block font-bold text-white text-sm">المقر الرئيسي</span>
                            <span className="text-xs text-slate-400">الإمارات العربية المتحدة - ابوظبي - البطين</span>
                        </div>
                    </li>
                </ul>
            </div>
        </section>
    </div>
);
