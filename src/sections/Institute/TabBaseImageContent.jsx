import { useState, useMemo, useEffect } from "react";
import RichTextRenderer from "../../components/RichTextRenderer";
import SafeImage from "../../components/SafeImage";
import { useProgramFaculty } from "../../context/ProgramFacultyContext";

export default function TabBaseImageContent({ data }) {
  const tabs = useMemo(() => {
    if (!Array.isArray(data?.tabs)) return [];
    return data.tabs;
  }, [data]);

  const [activeIndex, setActiveIndex] = useState(0);
  const { setFacultyKey } = useProgramFaculty();

  const activeTab = tabs[activeIndex];

  // Publish the active tab's faculty key so the "OUR PROGRAMS" section can
  // point its buttons at this faculty (like the live SAS page). Tabs without a
  // program_key (every non-SAS use) leave the shared state untouched.
  useEffect(() => {
    if (activeTab?.program_key) setFacultyKey(activeTab.program_key);
  }, [activeTab?.program_key, setFacultyKey]);

  if (!tabs.length) return null;

  return (
    <div className="bg-white py-12 sm:py-16 px-4">
      <div className="max-w-7xl mx-auto">
        {data?.header?.heading && (
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-oswald-medium font-[600] text-[#393939] uppercase mb-8 sm:mb-10">
            {data.header.heading}
          </h2>
        )}

        {/* Tab row matches the live SAS page (aiher.edu.in/sas): centred,
            evenly spaced, a hairline black rule underneath, and labels that
            wrap onto a second line instead of scrolling sideways. */}
        <div className="flex items-center justify-center gap-[8%] border-b border-black w-fit mx-auto my-8 max-sm:flex-col max-sm:gap-0 max-sm:w-full">
          {tabs.map((tab, index) => (
            <button
              key={index}
              onClick={() => setActiveIndex(index)}
              // No colour transition here (the live site has none): the active
              // label's colour is `transparent` with a gradient behind it, so
              // animating towards it makes the text flash grey mid-switch.
              className={`cursor-pointer text-center text-base sm:text-xl py-4 max-w-[440px] ${
                activeIndex === index
                  ? // Live site paints the active label with a teal→blue→purple
                    // gradient and repeats it as the underline via border-image.
                    "font-[500] bg-gradient-to-r from-[#0097B2] via-[#4267C8] to-[#91288D] bg-clip-text text-transparent border-b-4 border-transparent [border-image:linear-gradient(to_right,#0097B2,#4267C8,#91288D)_1]"
                  : "text-[#C1C1C1] hover:text-[#9a9a9a]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
          <div className="w-full lg:w-1/2">
            <RichTextRenderer html={activeTab.paragraph} />
          </div>
          <div className="w-full lg:w-1/2">
            <SafeImage
              src={activeTab.image}
              alt={activeTab.label}
              className="w-full h-auto rounded-lg object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
